export type ExperienceItem = {
  company: string;
  roleKey: string;
  periodKey: string;
  descriptionKeys: string[];
};

export const experience: ExperienceItem[] = [
  {
    company: "Electrolux",
    roleKey: "experience.electrolux.manager.role",
    periodKey: "experience.electrolux.manager.period",
    descriptionKeys: [
      "experience.electrolux.manager.desc1",
      "experience.electrolux.manager.desc2",
      "experience.electrolux.manager.desc3",
      "experience.electrolux.manager.desc4",
    ],
  },
  {
    company: "Electrolux",
    roleKey: "experience.electrolux.engineer.role",
    periodKey: "experience.electrolux.engineer.period",
    descriptionKeys: [
      "experience.electrolux.engineer.desc1",
      "experience.electrolux.engineer.desc2",
      "experience.electrolux.engineer.desc3",
    ],
  },
  {
    company: "Krit.pro",
    roleKey: "experience.krit.role",
    periodKey: "experience.krit.period",
    descriptionKeys: [
      "experience.krit.desc1",
      "experience.krit.desc2",
      "experience.krit.desc3",
    ],
  },
];
