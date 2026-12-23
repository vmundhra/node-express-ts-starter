# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [1.1.0](https://github.com/vmundhra/node-express-ts-starter/compare/v1.0.0...v1.1.0) (2026-12-22)

### Code Refactoring

- decouple service types with shared Zod domain input schemas (`src/schemas/`) and plain output DTOs/mappers, removing the redundant `toJSON` Mongoose plugin ([#3](https://github.com/vmundhra/node-express-ts-starter/pull/3))
- migrate `User` and `Token` models to Mongoose 9 `Schema.create(...)` for automatic inference of document, method, static, timestamp, `.lean()`, and hook types ([#4](https://github.com/vmundhra/node-express-ts-starter/pull/4))
- replace the untyped `paginate` Mongoose plugin with a strongly typed standalone `paginate` helper in `src/utils/paginate.ts` ([#4](https://github.com/vmundhra/node-express-ts-starter/pull/4))
- narrow persisted DB token operations with `PersistedTokenType` to match the schema enum and extend the ESLint `no-unsafe-class-instance-assignment` override to services for Mongoose `NativeDate` paths ([#4](https://github.com/vmundhra/node-express-ts-starter/pull/4))

### Bug Fixes

- fix misplaced `UserModel` generic (`UserDocument` in the `TVirtuals` slot instead of `THydratedDocumentType`), restoring Mongoose 9 typed projections and `toObject()`/`toJSON()` inference ([#4](https://github.com/vmundhra/node-express-ts-starter/pull/4))

### Documentation

- update `README.md` and model comments for the Zod schema architecture, `toJSON` plugin removal, `Schema.create`, and standalone `paginate` helper ([#3](https://github.com/vmundhra/node-express-ts-starter/pull/3), [#4](https://github.com/vmundhra/node-express-ts-starter/pull/4))

### Tests

- strengthen DTO boundary and privilege-stripping integration tests and migrate pagination unit tests to `tests/unit/utils/paginate.test.ts` ([#3](https://github.com/vmundhra/node-express-ts-starter/pull/3), [#4](https://github.com/vmundhra/node-express-ts-starter/pull/4))

## 1.0.0 (2026-12-17)

### Features

- initial release