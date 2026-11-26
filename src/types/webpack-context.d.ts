interface WebpackRequireContext {
  keys(): string[];
  <T>(id: string): T;
  id: string;
}

declare namespace NodeJS {
  interface Require {
    context(
      directory: string,
      useSubdirectories?: boolean,
      regExp?: RegExp,
      mode?: string
    ): WebpackRequireContext;
  }
}
