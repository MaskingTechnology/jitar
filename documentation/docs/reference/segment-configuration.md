---
description: Reference for segment files - structure, module paths, export keys and the access, version and as options.
---

# Segment configuration

A segment file lists the modules of one segment and the exports to include. For the concepts, see [Segments](../concepts/segments).

## Location and name

* Files are `*.json` in the `segments` folder of the [project configuration](./project-configuration), also in subfolders.
* The segment name is the file name without `.json`: `segments/order.json` is the segment `order`. Services refer to segments by this name.

## Structure

```json
{
    "<module path>":
    {
        "<export key>": { "access": "...", "version": "...", "as": "..." }
    }
}
```

| Part | Description |
|:--|:--|
| Module path | Relative to the `source` folder, like `./domain/account/getAccount`. No extension needed. A folder means its `index` module. A leading `./` or `/` is optional |
| Export key | The name of a named export, or `default` |
| Options | See below. `{}` uses all defaults |

## Options

| Option | Values | Default | Applies to |
|:--|:--|:--|:--|
| `access` | `private`, `protected`, `public` | `private` | Functions |
| `version` | `major`, `major.minor` or `major.minor.patch` | `0.0.0` | Functions |
| `as` | a name | the declared name, or the file name for an anonymous default export | Functions and classes |

Classes take no `access` or `version`; listing them registers them for [data transport](../concepts/data-transport#class-instances).

## Example

```json
{
    "./domain/account/getAccount": { "getAccount": { "access": "public" } },
    "./domain/account/createAccount": { "default": { "access": "public" } },
    "./domain/account/checkPassword": { "checkPassword": { "access": "protected" } },
    "./domain/employee/getEmployee":
    {
        "getEmployee": { "access": "public", "version": "1.0.0" },
        "getEmployeeV2": { "access": "public", "version": "2.0.0", "as": "getEmployee" }
    },
    "./domain/account/Account": { "default": {} }
}
```

## Build errors

| Error | Cause |
|:--|:--|
| `Segmented module not found '<file>'` | The module path doesn't exist in the compiled source |
| `Module '<file>' does not export '<key>'` | The export key doesn't exist |
| `The export '<key>' from file '<file>' is not a function or a class.` | The export is a variable, like an arrow function |
| `Function '<name>' from file '<file>' is not async` | The function isn't `async` |
| `Implementation '<key>' of module '<file>' has an invalid access level '<access>'` | Unknown access level |
| `Implementation '<key>' of module '<file>' has an invalid version '<version>'` | Malformed version |
| `Procedure '<fqn>' has a duplicate implementation with version '<version>'` | The same name and version registered twice |
| `Procedure '<fqn>' has different implementations in segment '<a>' and segment '<b>'` | A function in several segments with different versions, access or names |
| `Module '<file>' has a circular export of '<key>'` | Re-exports that point at each other |
| `Segment filename '<file>' is invalid` | The file name can't be used as a segment name |

All errors are wrapped in `Build failed` and `Failed reading segment from '<file>'`. See the [errors reference](./errors).
