export const campusAppearancePalettes = Object.freeze({
  shirt: Object.freeze(["#7a43d1", "#f2eee5", "#e67352", "#39765a", "#30303d"]),
  skin: Object.freeze(["#c79169", "#e7baa0", "#aa7556", "#876047", "#6c4938"]),
  hair: Object.freeze(["#282329", "#312b30", "#927352", "#a9744c", "#d4b47e"]),
  pants: Object.freeze(["#283347", "#46546f", "#56545f", "#665949", "#363b33"]),
});

export const campusAvatarOptions = [
  ["male", "Male"],
  ["female", "Female"],
];

const palettes = Object.entries(campusAppearancePalettes);
export const defaultCampusAppearance = Object.freeze({
  ...Object.fromEntries(palettes.map(([key, colors]) => [key, colors[0]])),
  avatar: campusAvatarOptions[0][0],
});
const appearanceFields = Object.keys(defaultCampusAppearance);

export function readCampusAppearance(value) {
  return {
    ...Object.fromEntries(
      palettes.map(([key, colors]) => [
        key,
        colors.includes(value?.[key])
          ? value[key]
          : defaultCampusAppearance[key],
      ]),
    ),
    avatar: campusAvatarOptions.some(([avatar]) => avatar === value?.avatar)
      ? value.avatar
      : defaultCampusAppearance.avatar,
  };
}

export function campusAppearanceChanged(appearance, previous) {
  return appearanceFields.some((key) => appearance[key] !== previous[key]);
}
