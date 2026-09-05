import { Layout } from "./Layout";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { ExperienceSection } from "../sections/ExperienceSection";
import { SkillsSection } from "../sections/SkillsSection";
import { ProjectsSection } from "../sections/ProjectsSection";
import { ContactSection } from "../sections/ContactSection";
import { EducationSection } from "../sections/EducationSection";
import { AboutSection } from "../sections/AboutSection";
import { LinguaCatPage } from "../pages/LinguaCatPage";
import { LinguaCatEmailConfirmedPage } from "../pages/LinguaCatEmailConfirmedPage";

export function App() {
  const { t } = useTranslation();
  const path = window.location.pathname.replace(/\/+$/, "") || "/";

  if (path === "/linguacat") {
    return <LinguaCatPage />;
  }

  if (path === "/linguacat/email-confirmed") {
    return <LinguaCatEmailConfirmedPage />;
  }

  return (
    <Layout>
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-4"
      >
        <h1 className="text-5xl font-bold">{t("hero.name")}</h1>
        <p className="text-xl text-white/80">{t("hero.title")}</p>
        <p className="text-sm text-white/50">{t("hero.location")}</p>
        <p className="text-white/60 max-w-3xl">{t("hero.subtitle")}</p>
      </motion.section>

      <ExperienceSection />
      <ProjectsSection />
      <SkillsSection />
      <EducationSection />
      <ContactSection />
      <AboutSection />
    </Layout>
  );
}
