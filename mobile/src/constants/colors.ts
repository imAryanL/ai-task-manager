// colors.ts
// All the colors the app uses, in one place.
// A screen says colors.orange instead of typing the color code, so one change updates every screen.
// It also has the list of priorities with the label and chip colors for each one.

export const colors = {
  // the main color, used for buttons and links
  orange: "#C2410C",

  // text
  ink: "#14171F",
  muted: "#5B6270",

  // backgrounds
  white: "#FFFFFF",
  lightGrey: "#F7F8FA",

  // lines around cards and input boxes
  border: "#DDE0E6",
  inputBorder: "#8A91A0",

  // errors and delete buttons
  red: "#B42318",
};

// the three priorities, in order, with the label and chip colors for each
export const priorities = [
  { value: "low", label: "Low", textColor: "#1F6F43", backgroundColor: "#E4F5EA" },
  { value: "medium", label: "Medium", textColor: "#1D4ED8", backgroundColor: "#E8EEFD" },
  { value: "high", label: "High", textColor: "#B42318", backgroundColor: "#FDECEA" },
];
