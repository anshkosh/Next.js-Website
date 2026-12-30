// `link` turns the first matching words of the answer into a link.
export const faqData: { question: string; answer: string; link?: { text: string; href: string } }[] = [
  {
    question: "What is Anshkosh?",
    answer: "Anshkosh helps people explore Indian startup profiles and gives founders a place to explain their idea, share evidence, and publish profile updates. Founders can also use our free tools to plan customer conversations, choose MVP features, prepare launch materials, and estimate runway. The current site is an early-access pilot.",
  },
  {
    question: "Is listing my startup free?",
    answer: "Yes. Listing is free and stays free. Optional paid services, such as priority review and featured placement, are explained on the Pricing page.",
    link: { text: "Pricing page", href: "/pricing" },
  },
  {
    question: "What happens after I submit?",
    answer: "The team reviews your startup profile before it appears in public discovery. Keep the problem, audience, current stage, and supporting evidence clear. You can manage your startup from your dashboard; once published, you can share updates as you build.",
  },
  {
    question: "How long does review take?",
    answer: "The current free review time is shown on the submission form and on your dashboard while your profile waits. Priority Review gives you a decision within 2 working days. See the Pricing page.",
    link: { text: "Pricing page", href: "/pricing" },
  },
  {
    question: "What do Priority Review and Featured Week include?",
    answer: "Priority Review gets your profile reviewed within 2 working days. Featured Week puts a published profile in the Featured row at the top of Discover for 7 days, with one social post about your startup. Paying never changes review decisions, votes or leaderboard ranks. Both are sold on Payhip, and prices are on the Pricing page.",
    link: { text: "Pricing page", href: "/pricing" },
  },
  {
    question: "Can I edit my listing after it's published?",
    answer: "Yes. Open your startup from your dashboard, make your changes and submit them. The team reviews the changes first, and your current listing stays live until they are approved.",
  },
  {
    question: "Can I use the tools without an account?",
    answer: "Yes. All nine founder tools are free to use without signing in, including their copy and download features. Drafts are saved in your browser on this device when storage is available. Use downloads to keep a copy; drafts do not automatically sync across devices.",
  },
  {
    question: "What can I do during the pilot?",
    answer: "Explore published startup profiles, upvote or downvote startup profiles, and give feedback. Founders can create an account, submit a startup for review, and publish progress updates. Everyone can use the free founder tools. Listing is free; optional paid founder services are on the Pricing page.",
    link: { text: "Pricing page", href: "/pricing" },
  },
  {
    question: "How do votes and signals work?",
    answer: "Signals show participation, not verified traction. They combine net votes (upvotes minus downvotes) with activity points: 2 points per founder publishing day, up to 10 days (20 points); 2 per approved community participant, up to 20 participants (40 points); and 3 per participant with a founder reply, up to 10 participants (30 points). Publishing days combine startup updates and approved, published public founder journal entries, counted once per distinct date. Participants are grouped by email address, or by commenter name for older imported comments that have no email address. Repeated comments and reply edits do not add points; owner comments are excluded, as are private, pending, rejected and future journal entries. Tied startups share a rank, and the next rank skips the tied positions. Startups with zero or negative signals are unranked. Voting cookies, request checks and rate limits help reduce abuse, but do not prove that every vote comes from a different person. Founders must not buy or fabricate votes. See the leaderboard for each startup’s breakdown.",
    link: { text: "leaderboard", href: "/leaderboard" },
  },
  {
    question: "How are startups reviewed?",
    answer: "Startup profiles are reviewed before publication. Founders should clearly describe the problem, approach, current stage and evidence, and remain responsible for their claims. Publication is not identity certification or independent verification of every result, and does not prove business registration, traction or product-market fit.",
  },
  {
    question: "Which startups can apply?",
    answer: "Founders should have a demonstrable prototype, service, or clear offer; a specific problem and audience; a testable hypothesis; evidence or a plan to gather it; and willingness to publish updates and limitations.",
  },
];
