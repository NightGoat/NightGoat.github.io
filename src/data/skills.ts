export type SkillGroup = {
  titleKey: string;
  skills: {
    name: string;
  }[];
};

export const skills: SkillGroup[] = [
  {
    titleKey: "skills.leadership",
    skills: [
      { name: "Engineering Leadership" },
      { name: "Team Management" },
      { name: "Mentoring & Feedback" },
      { name: "Delivery & Planning" },
      { name: "Cross-functional Collaboration" },
    ],
  },
  {
    titleKey: "skills.mobile",
    skills: [
      { name: "Kotlin" },
      { name: "Kotlin Multiplatform" },
      { name: "Android SDK" },
      { name: "Jetpack Compose" },
      { name: "Swift" },
      { name: "SwiftUI" },
    ],
  },
  {
    titleKey: "skills.architecture",
    skills: [
      { name: "Mobile Architecture" },
      { name: "MVVM / MVI" },
      { name: "Redux-style State Management" },
      { name: "Offline-first Applications" },
      { name: "Cross-platform Architecture" },
    ],
  },
  {
    titleKey: "skills.tooling",
    skills: [
      { name: "Ktor" },
      { name: "Spring Framework" },
      { name: "Automated Testing" },
      { name: "REST APIs" },
      { name: "IoT Integration" },
      { name: "NFC / Camera / ML Scanning" },
      { name: "CI / Code Review Practices" },
    ],
  },
];
