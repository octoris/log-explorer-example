import neostandard from 'neostandard'

export default [
  { ignores: ['data/**'] },
  ...neostandard(),
  // These run in the browser
  { files: ['public/**'], languageOptions: { globals: { EventSource: 'readonly', location: 'readonly' } } },
  {
    rules: {
      // Named functions use the function keyword, arrows are for callbacks
      'func-style': ['error', 'declaration'],
      // Define things before they are used
      'no-use-before-define': ['error', { functions: true, classes: true, variables: true }]
    }
  }
]
