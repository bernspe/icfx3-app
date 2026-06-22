# Principles for the architecture of the ICFx application:

## Coding Style
- the code should be written in TypeScript and follow the Vue 3 Composition API style
- the code should be organized in a modular way, with clear separation of concerns between components
- short coding is preferred, max length of components is 200 lines
- use ponytail plugin for code optimization
- unit testing -> implementation

## Data Sources
- per default the application will use the original.json file (copy it from /Users/peterbernstein/Vue/qbuilder3/data/original.json)
- if the app is started with a questionnaire name query parameter, the questionnaire should be loaded from the server, as specified in the qbuilder3 app
- the qbuilder variants can be retrieved from this endpoint (e.g. for the variant named peter1): 
https://qbuilder.renecol.org/php/get_variant.php?name=peter1

## Storage
- for dev purposes all answers shall be stored in localStorage and loaded from there on app mount. 
- suitable format for storage json needs to be specified
- there should be a clear button to empty localStorage