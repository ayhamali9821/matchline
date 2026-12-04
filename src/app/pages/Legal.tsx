import { useEffect } from "react";
import { Link } from "react-router";
import { LogoMark } from "../layouts/shell/Logo";
import { PublicFooter } from "../components/shared/PublicFooter";

// Terms of use and privacy policy. Plain language, matching what the product really does.
// A lawyer should review both before launch; the "Last updated" date changes with every edit.

const UPDATED = "4 December 2026";
type Section = { id: string; title: string; body: React.ReactNode };

function LegalPage({ title, intro, sections, other }: { title: string; intro: string; sections: Section[]; other: [string, string] }) {
  useEffect(() => { document.title = `${title} · Matchline`; window.scrollTo(0, 0); }, [title]);
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-divider px-6 py-4 lg:px-10"><Link to="/" className="flex w-fit items-center gap-2"><LogoMark size={26} /><span className="text-lg font-bold tracking-tight">Matchline</span></Link></header>
      <main className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="On this page" className="lg:sticky lg:top-8 lg:self-start">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">On this page</p>
          <ol className="space-y-1.5 text-sm">{sections.map((s, i) => <li key={s.id}><a href={`#${s.id}`} className="text-muted-foreground hover:text-foreground">{i + 1}. {s.title}</a></li>)}</ol>
          <Link to={other[1]} className="mt-6 block text-sm underline underline-offset-2">{other[0]}</Link>
        </nav>
        <article className="min-w-0 space-y-8">
          <div className="space-y-3"><h1 className="text-4xl font-bold">{title}</h1><p className="text-sm text-muted-foreground">Last updated {UPDATED}</p><p className="text-muted-foreground">{intro}</p></div>
          {sections.map((s, i) => (
            <section key={s.id} id={s.id} className="scroll-mt-8 space-y-3 border-t border-divider pt-6 text-[15px] leading-relaxed [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
              <h2 className="text-xl font-semibold">{i + 1}. {s.title}</h2>{s.body}
            </section>))}
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}

const CONTACT = <>Write to us from <b>Settings → Requests</b> in your account, or reply to any email Matchline sent you.</>;

export function TermsPage() {
  return <LegalPage title="Terms of use" other={["Read the privacy policy", "/privacy"]}
    intro="These terms are the agreement between you and Matchline when you use the website as a student, a company or a visitor. By creating an account you accept them."
    sections={[
      { id: "service", title: "What Matchline is", body: <p>Matchline matches students, graduates, course learners and career switchers with internships and trainings in Jordan, based on their skills. Companies post opportunities, students apply, and both sides rate each other after interviews and trainings. Matchline is not an employer or a recruitment agency and does not promise anyone a placement.</p> },
      { id: "accounts", title: "Your account", body: <ul>
        <li>You must be at least 16 years old.</li>
        <li>One person, one account. Keep your password private; you are responsible for what happens in your account.</li>
        <li>University students sign up with their university email. Confirming it is how we verify you're a student there.</li>
        <li>Companies are checked by our team before they can post. We may ask for documents and may refuse a company.</li>
      </ul> },
      { id: "honesty", title: "Be honest", body: <><p>The matching only works if profiles are true. You agree to:</p><ul>
        <li>rate your own skill levels honestly and only add evidence that is yours;</li>
        <li>take the assessment yourself, without help or tools that answer for you;</li>
        <li>as a company, post real opportunities and rate students fairly after interviews and trainings.</li>
      </ul><p>When companies rate a skill lower than the student did, the level can change automatically, and a skill can lock after repeated drops. These rules are shown in the product and apply to everyone.</p></> },
      { id: "conduct", title: "What's not allowed", body: <ul>
        <li>Harassment, threats, discrimination or hateful content, in messages, reviews or interviews.</li>
        <li>Fake documents, fake companies, or opportunities that ask students to pay.</li>
        <li>Copying other people's data from Matchline, or using bots or scrapers.</li>
        <li>Trying to break, overload or get around the security of the website.</li>
      </ul> },
      { id: "reviews", title: "Reviews and ratings", body: <p>Students can review companies after an interview or a training, and companies rate students. Reviews must be about real experiences. Our team can hide a review that breaks these terms; the author is told why. Anyone can report a review they think is unfair.</p> },
      { id: "enforcement", title: "Warnings and suspension", body: <p>If you break these terms we may warn you, suspend your account for a time, or close it. We always give a reason. If you think we got it wrong, tell us and a person will look again.</p> },
      { id: "ending", title: "Closing your account", body: <p>You can ask to delete your account in Settings at any time. It is deleted after a short waiting period during which you can cancel. If you are in an active training, the deletion waits until the training ends. See the <Link to="/privacy" className="underline">privacy policy</Link> for what happens to your data.</p> },
      { id: "liability", title: "Our responsibility", body: <p>We work to keep Matchline accurate and available, but we provide it "as is". We are not responsible for decisions companies or students make, for what happens during a training, or for content users post. Nothing in these terms limits rights you have under Jordanian law.</p> },
      { id: "changes", title: "Changes", body: <p>We may update these terms. If a change matters, we'll tell you by email or in the app before it takes effect. The date at the top shows the latest version.</p> },
      { id: "law", title: "Law and contact", body: <><p>These terms follow the laws of the Hashemite Kingdom of Jordan, and the courts of Amman decide any dispute.</p><p>{CONTACT}</p></> },
    ]} />;
}

export function PrivacyPage() {
  return <LegalPage title="Privacy policy" other={["Read the terms of use", "/terms"]}
    intro="This explains what we collect, why, who sees it, and what you can do about it. We collect only what the matching needs."
    sections={[
      { id: "collect", title: "What we collect", body: <ul>
        <li><b>Account:</b> name, email, password (stored only as a secure hash) and, if you add it, your phone number.</li>
        <li><b>Students:</b> who you are (university student, graduate, course learner or career switcher), university, major, graduation year, city, links you add, track, skills with your levels and evidence, interests, availability, assessment answers and results.</li>
        <li><b>Companies:</b> company details, sector, offices, registration documents, the people who use the account, and the opportunities you post.</li>
        <li><b>Activity:</b> applications, interviews, decisions, trainings, reviews, ratings, messages, reports and requests.</li>
        <li><b>Security:</b> sign-in times, the device and browser of active sessions, and your IP address, to keep accounts safe and stop abuse.</li>
      </ul> },
      { id: "why", title: "Why we use it", body: <><ul>
        <li>To match students with opportunities and explain every score.</li>
        <li>To run applications, interviews and trainings, and send the emails about them.</li>
        <li>To check that companies are real and that skill levels stay honest.</li>
        <li>To keep Matchline secure and fix problems.</li>
      </ul><p>We don't sell your data and we don't use it for advertising.</p></> },
      { id: "who", title: "Who sees what", body: <ul>
        <li><b>Companies</b> see a student's profile (skills, levels, evidence, interests, background) in search and when the student applies. Your phone number and email are shared with a company only once an interview is booked.</li>
        <li>Students can <b>hide their profile</b> from whole sectors or specific companies in Settings → Visibility.</li>
        <li><b>Students</b> see a company's public profile and the reviews other students wrote.</li>
        <li>The <b>Matchline team</b> sees what it needs to verify companies, handle reports and requests, and keep the platform fair. Every admin decision is logged with its reason.</li>
        <li><b>Universities</b> have no access to Matchline accounts.</li>
      </ul> },
      { id: "providers", title: "Services we use", body: <><p>A few companies process data for us, only to run Matchline:</p><ul>
        <li>hosting for the website and the database;</li>
        <li>an email provider to send codes and notifications;</li>
        <li>file storage for documents and uploads;</li>
        <li>error monitoring, which may receive technical details when something breaks.</li>
      </ul><p>Some of them store data outside Jordan. They may use it only to provide their service to us.</p></> },
      { id: "cookies", title: "Cookies", body: <p>We use one sign-in cookie to keep you logged in, and your browser's storage for things like the theme and sign-up drafts. We don't use advertising or tracking cookies.</p> },
      { id: "keep", title: "How long we keep it", body: <ul>
        <li>Your data stays while your account is open.</li>
        <li>When you delete your account, it is removed after the waiting period. We may keep what the law requires, and decisions in the admin log, which keep only names.</li>
      </ul> },
      { id: "rights", title: "Your choices and rights", body: <ul>
        <li>See and edit your profile at any time; download your data from Settings → Data &amp; account.</li>
        <li>Choose which notifications you get by email.</li>
        <li>Pause your profile, hide it from companies, or delete your account.</li>
        <li>Ask us to correct something you can't edit yourself, such as your name after verification.</li>
      </ul> },
      { id: "security", title: "Security", body: <p>Passwords are hashed, connections are encrypted, companies and admins use two-step sign-in, and sign-in attempts are rate-limited. No system is perfect; if we learn of a breach that affects you, we'll tell you.</p> },
      { id: "children", title: "Age", body: <p>Matchline is for people 16 and older. If we learn that someone younger made an account, we close it.</p> },
      { id: "contact", title: "Changes and contact", body: <><p>If we change this policy in a way that matters, we'll tell you before it takes effect.</p><p>{CONTACT}</p></> },
    ]} />;
}
