/** Where {@link indexedDbDraftStorage} keeps drafts. */
export interface IndexedDbDraftStorageOptions {
  /** The database's name. `form-drafts` by default. */
  readonly databaseName?: string;
  /** The object store's name inside it. `drafts` by default. */
  readonly storeName?: string;
}
