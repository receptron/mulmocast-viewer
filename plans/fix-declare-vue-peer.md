# Declare vue as a peer dependency

Issue: #93

The library build leaves `vue` to the application, but `package.json` does not say so. A project without `vue` gets no warning and the import fails.

`vue` becomes a peer dependency. The package test, which already compared the type declarations with `package.json`, no longer makes an exception for `vue` and also checks the built module.
