export type Project = {
  titleKey: string;
  categoryKey: string;
  problemKey: string;
  actionKey: string;
  resultKey: string;
  url?: string;
  linkKey?: string;
};

export const projects: Project[] = [
  ...["cooking", "leadership", "linguacat"].map((id) => ({
    titleKey: `projects.${id}.title`,
    categoryKey: `projects.${id}.category`,
    problemKey: `projects.${id}.problem`,
    actionKey: `projects.${id}.action`,
    resultKey: `projects.${id}.result`,
    ...(id === "linguacat" ? {
      url: "https://nightgoat.github.io/linguacat/",
      linkKey: "projects.linguacat.link",
    } : {}),
  })),
];
