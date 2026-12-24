export const nieaReceiverPermits = {
  valid: [
    ['A suffix', 'WML 92/173 LN/34/556/A'],
    ['CM suffix', 'WML 92/153 LN/34/556/CM'],
    ['existing M and version suffixes', 'WML 07/61 LN/13/02/M/V2']
  ],
  invalid: [
    ['unknown suffix', 'WML 92/173 LN/34/556/B'],
    ['short digit groups before A', 'WML 07/61 LN/13/02/A'],
    ['version after CM', 'WML 92/153 LN/34/556/CM/V2']
  ]
}
