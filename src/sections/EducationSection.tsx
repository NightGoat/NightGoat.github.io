import { useTranslation } from "react-i18next";

export function EducationSection() {
  const { t } = useTranslation();

  return (
    <section id="education" className="mt-24">
      <h2 className="text-3xl font-bold mb-8">{t("education.title")}</h2>
      <div className="space-y-4">
        {([ ["master", "2012–2014"], ["bachelor", "2008–2012"] ] as const).map(([degree, years]) => (
          <div key={degree}>
            <h3 className="text-xl font-semibold">{t(`education.${degree}`)}</h3>
            <p className="text-sm text-white/50 mt-1">{years}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
