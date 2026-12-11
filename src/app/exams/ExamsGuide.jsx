import { Fragment } from "react";
import Link from "next/link";
import ContentAd from "@/components/Ads/ContentAd";
import { adAfterIndexes, countWords } from "@/components/Ads/adContent";

const SECTIONS = [
  {
    title: "How to read the exam table",
    paragraphs: [
      "Each row on this page is one exam. The first column shows the name of the exam, its category and, where available, a short description and a link to the official website. The remaining columns show the three dates that matter most: when applications open, the last date to apply and the date of the examination.",
      "A dash in any column means that the date has not been added yet. Conducting bodies often announce the application window first and publish the exam date later, so it is worth checking back. Exams whose dates are over are removed from this list automatically, which keeps the table focused on what you can still act on.",
    ],
  },
  {
    title: "Before you apply",
    paragraphs: [
      "Read the official notification from start to finish before filling the form. Check the educational qualification, the age limit and the date on which your age is counted, reservation and relaxation rules, the application fee and the list of documents to upload. Most rejected applications fail on one of these basic points rather than on marks.",
      "Keep a recent passport-size photograph, a clear scan of your signature, an identity proof and your certificates ready in one folder. Application portals usually accept files only within a fixed size and dimension. Use the same mobile number and email address for every exam so that you do not miss an admit card or a result message.",
      "Do not wait for the last date. Payment failures and slow servers are common in the final two days, and a form without a successful fee payment is normally treated as not submitted. After applying, download the confirmation page and save the registration number.",
    ],
  },
  {
    title: "Planning your preparation around dates",
    paragraphs: [
      "Once you know the exam date, count the weeks you actually have and divide the syllabus across them. Give more time to subjects that carry more marks and to the areas where your score is weak today. Keep the last two or three weeks only for revision and full-length mock tests.",
      "Solve previous years' question papers under timed conditions. They show the real level of difficulty, the topics that repeat and how quickly you need to answer. After every test, spend as much time reviewing mistakes as you spent writing it.",
      "If two exams fall close to each other, compare their syllabus. Many recruitment tests share reasoning, quantitative aptitude, English and general awareness, so one preparation plan can serve several exams with a small amount of extra reading for each.",
    ],
  },
  {
    title: "Admit card and exam day",
    paragraphs: [
      "Admit cards are usually released on the official website a few days to a few weeks before the exam. Download it early and check your name, photograph, exam centre, reporting time and instructions. If anything is wrong, contact the conducting body immediately using the helpline given in the notification.",
      "Visit or map your exam centre in advance, carry the original identity proof mentioned on the admit card and reach before the reporting time. Candidates arriving after the gate closes are generally not allowed to write the exam.",
    ],
  },
];

const FAQS = [
  {
    q: "Why has an exam I saw earlier disappeared from the list?",
    a: "Exams are hidden once their application and exam dates are over. If a conducting body extends a date and the listing is updated, the exam appears again.",
  },
  {
    q: "Are the dates on this page final?",
    a: "Dates can be changed by the conducting body at any time. Treat this table as a quick reference and confirm every date on the official website before you apply or travel.",
  },
  {
    q: "Where can I find job notifications and entrance exams?",
    a: "Government recruitment updates are listed on the Latest Job Notifications page, and postgraduate entrance exams are on the PG Entrance page.",
  },
];

export default function ExamsGuide() {
  const adAfter = new Set(adAfterIndexes(SECTIONS.map((s) => countWords(s.paragraphs.join(" ")))));

  return (
    <section className="mx-auto w-full max-w-4xl px-4 pt-8 pb-16">
      {SECTIONS.map((section, i) => (
        <Fragment key={section.title}>
          <h2 className="mt-8 text-lg md:text-xl font-bold text-slate-900">{section.title}</h2>
          {section.paragraphs.map((p) => (
            <p key={p.slice(0, 40)} className="mt-3 text-sm leading-7 text-slate-600">{p}</p>
          ))}
          {adAfter.has(i) && <ContentAd index={[...adAfter].indexOf(i)} />}
        </Fragment>
      ))}

      <h2 className="mt-10 text-lg md:text-xl font-bold text-slate-900">Frequently asked questions</h2>
      {FAQS.map((faq) => (
        <div key={faq.q} className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-slate-800">{faq.q}</h3>
          <p className="mt-1.5 text-sm leading-7 text-slate-600">{faq.a}</p>
        </div>
      ))}

      <p className="mt-8 text-sm text-slate-600">
        See also: <Link href="/latest-job-notifications" className="font-semibold text-orange-600 hover:underline">Latest Job Notifications</Link>
        {" · "}
        <Link href="/pg-entrance" className="font-semibold text-orange-600 hover:underline">PG Entrance Exams</Link>
        {" · "}
        <Link href="/tools/exam-image-compressor" className="font-semibold text-orange-600 hover:underline">Exam Image Compressor</Link>
      </p>
    </section>
  );
}
