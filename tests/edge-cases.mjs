export const cases = [
  {"kind":"date","name":"Accepts a regular ISO date","input":"2030-04-02","expected":true},
  {"kind":"date","name":"Accepts a leap day in 2024","input":"2024-02-29","expected":true},
  {"kind":"date","name":"Accepts a leap day in 2000","input":"2000-02-29","expected":true},
  {"kind":"date","name":"Rejects a leap day in 1900","input":"1900-02-29","expected":false},
  {"kind":"date","name":"Rejects a leap day in 2023","input":"2023-02-29","expected":false},
  {"kind":"date","name":"Rejects month zero","input":"2030-00-10","expected":false},
  {"kind":"date","name":"Rejects month thirteen","input":"2030-13-10","expected":false},
  {"kind":"date","name":"Rejects day zero","input":"2030-04-00","expected":false},
  {"kind":"date","name":"Rejects day thirty two","input":"2030-04-32","expected":false},
  {"kind":"date","name":"Rejects an empty date","input":"","expected":false},
  {"kind":"date","name":"Requires padded month and day","input":"2030-4-2","expected":false},
  {"kind":"date","name":"Rejects a time appended to a date","input":"2030-04-02T12:00","expected":false},
];
