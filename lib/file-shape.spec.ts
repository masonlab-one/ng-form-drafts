// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

// One exported unit per source file, the file named after it in kebab case (ApiError -> api-error.ts). Helpers the
// file does not export stay beside the one unit that uses them; the public-api.ts entry points only re-export.
const root = fileURLToPath(new URL('.', import.meta.url));

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      return sourceFiles(path);
    }
    return entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts') && entry.name !== 'public-api.ts'
      ? [path]
      : [];
  });
}

function exportedNames(path: string): string[] {
  const file = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest);
  return file.statements.flatMap((statement) => {
    const exported = ts.canHaveModifiers(statement)
      ? (ts.getModifiers(statement) ?? []).some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)
      : false;
    if (!exported) {
      return [];
    }
    if (ts.isVariableStatement(statement)) {
      return statement.declarationList.declarations.map((declaration) => declaration.name.getText(file));
    }
    const name = (statement as ts.DeclarationStatement).name;
    return name ? [name.getText(file)] : [];
  });
}

const kebab = (name: string): string =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/_/g, '-')
    .toLowerCase();

describe('file shape', () => {
  it('has one exported unit per file, named like the file', () => {
    const problems = sourceFiles(root).flatMap((path) => {
      const names = exportedNames(path);
      const file = relative(root, path);
      if (names.length > 1) {
        return [`${file} exports ${String(names.length)} units: ${names.join(', ')}`];
      }
      const [name] = names;
      if (names.length === 1 && name !== undefined && basename(path, '.ts') !== kebab(name)) {
        return [`${file} exports ${name}; name the file ${kebab(name)}.ts`];
      }
      return [];
    });
    expect(problems).toEqual([]);
  });
});
