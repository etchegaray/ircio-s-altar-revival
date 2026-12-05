import { useTranslation } from "react-i18next";

const History = () => {
  const { t } = useTranslation();

  return (
    <section className="container mx-auto px-4 py-16">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-3xl font-bold md:text-2xl mb-8">{t("home.history_title")}</h2>

        <div className="space-y-6 text-muted-foreground leading-relaxed text-lg">
          <p>{t("home.history_text")}</p>
          <p>{t("home.history_text_2")}</p>
          <p>{t("home.history_text_3")}</p>
        </div>

        <div className="mt-12">
          <h3 className="text-3xl font-bold md:text-2xl mb-6">{t("home.authors_title")}</h3>
          <div className="space-y-6 text-muted-foreground leading-relaxed text-lg">
            <p>{t("home.author_gamiz")}</p>
            <p>{t("home.author_murillas")}</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default History;
