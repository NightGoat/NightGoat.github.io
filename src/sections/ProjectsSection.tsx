import { projects } from "../data/projects";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";

export function ProjectsSection() {
  const { t } = useTranslation();

  return (
    <section id="projects" className="mt-24">
      <h2 className="text-3xl font-bold mb-4">{t("projects.title")}</h2>
      <p className="text-white/60 max-w-3xl mb-12">{t("projects.intro")}</p>

      <div className="grid md:grid-cols-2 gap-8">
        {projects.map((project, index) => (
          <motion.div
            key={project.titleKey}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: index * 0.1 }}
            className="rounded-xl border border-white/10 p-6 space-y-4"
          >
            <div className="space-y-2">
              <h3 className="text-xl font-semibold">{t(project.titleKey)}</h3>
              <p className="text-sm text-white/50">{t(project.categoryKey)}</p>
            </div>

            <div className="space-y-3 text-sm">
              <p>
                <span className="font-semibold text-white">{t("projects.problem")}</span>{" "}
                {t(project.problemKey)}
              </p>
              <p>
                <span className="font-semibold text-white">{t("projects.action")}</span>{" "}
                {t(project.actionKey)}
              </p>
              <p>
                <span className="font-semibold text-white">{t("projects.result")}</span>{" "}
                {t(project.resultKey)}
              </p>
            </div>
            {project.url && project.linkKey && (
              <a href={project.url} className="inline-block text-sm text-accent underline underline-offset-4">
                {t(project.linkKey)} →
              </a>
            )}
          </motion.div>
        ))}
      </div>
    </section>
  );
}
