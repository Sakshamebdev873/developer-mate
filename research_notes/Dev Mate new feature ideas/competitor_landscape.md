# Competitor landscape: AI coding tutors and learning assistants for beginners (as of December 2026)

Scope note: `docs/IMPROVEMENTS.md` already covers CS50's Duck, Khanmigo and Codecademy, and proposes a hint ladder, check-my-understanding quizzes, explain-it-back, predict-then-run, learner profile, recaps, concept tracker, practice exercises, spaced review, in-browser code execution, screenshot upload, smart paste, code-aware composer, diff view, file/gist import, edit-and-resend, follow-up chips, simpler/more-detail, reply feedback, share, export, shortcuts, folders, long-session nudges, no-streaks, crisis safety net, password reset, GitHub/Google sign-in, try-without-account and classroom mode. These notes focus on what that list does not cover, or where a competitor shows a better design. Research was done on 8 December 2026 with ~20 search/fetch calls; several products (Replit, Brilliant, freeCodeCamp, Codecademy beyond the existing doc, VS Code/Discord tutors) got thin or no coverage and are listed under Gaps.

## 1. General-assistant learning modes (ChatGPT Study Mode, Claude Learning mode / Claude Code output styles, Gemini Guided Learning)

### Takeaway
All three big assistants shipped a "teach, don't tell" mode in mid-2025 (ChatGPT 29 Jul, Gemini 6 Aug, Claude learning mode opened to all users in Aug 2025 after an April 2025 education-only launch). They all use Socratic questions, scaffolding and quizzes, but they are opt-in toggles that a learner can switch off in one click, and at least ChatGPT's runs on system instructions alone, so the vendor admits behaviour is inconsistent. The new ideas for Dev Mate are in the details: Claude Code's "TODO(human)" pattern (the learner writes the key lines), "Insight" callouts, Gemini's study plan with several starting points plus diagrams/video, and ChatGPT's "study hours" schedule.

### Cited Findings
**ChatGPT Study Mode**
- Launched 29 July 2025 for logged-in Free, Plus, Pro and Team users, with ChatGPT Edu to follow. — [OpenAI](https://openai.com/index/chatgpt-study-mode/)
- Features (OpenAI's description): interactive prompts (Socratic questions, hints, self-reflection prompts, instead of giving "answers outright"); scaffolded responses split into sections that show how topics connect; personalisation using skill-check questions **and memory from past chats**; knowledge checks (quizzes and open-ended questions with feedback); can be toggled on or off during any conversation. — [OpenAI](https://openai.com/index/chatgpt-study-mode/)
- Implementation: **custom system instructions, not a separate model**, written with teachers, scientists and pedagogy experts. OpenAI says this means "behavior can be inconsistent" and plans to train the behaviour into its main models later. — [OpenAI](https://openai.com/index/chatgpt-study-mode/)
- Improvements OpenAI said were planned: clearer visualisations for dense concepts, **goal setting and progress tracking across chats**, deeper personalisation. (Planned at launch; I did not confirm whether these have shipped by Dec 2026.) — [OpenAI](https://openai.com/index/chatgpt-study-mode/)
- Turned on via Tools > "Study and learn"; available on web, iOS and Android with any model; not available inside GPTs or Projects. It can work from uploaded files and images, though OpenAI notes it may miss details in an image. — [OpenAI Help Center](https://help.openai.com/en/articles/11780217-study-mode-in-chatgpt) (via search summary)
- Some ChatGPT Edu admins can **require** Study mode for all chats, and parents of teen accounts can set **"Study hours"** during which new conversations start in Study mode. — [OpenAI Help Center](https://help.openai.com/en/articles/11780217-study-mode-in-chatgpt) (via search summary; not fetched directly)

**Claude (Claude.ai learning mode; Claude Code output styles)**
- Learning mode launched April 2025 as part of Claude for Education, then was made available to all Claude.ai users via the style dropdown. — [Engadget](https://www.engadget.com/ai/anthropic-brings-claudes-learning-mode-to-regular-users-and-devs-170018471/); [Anthropic](https://www.anthropic.com/news/introducing-claude-for-education)
- It uses a Socratic approach, asking questions such as "How would you approach this problem?" rather than giving answers. — [VentureBeat](https://venturebeat.com/business/anthropic-flips-the-script-on-ai-in-education-claude-learning-mode-makes-students-do-the-thinking)
- Critics note the obvious weakness: switching out of learning mode for a quick answer is one click away. — search summary of coverage including [Tom's Guide](https://www.tomsguide.com/ai/claudes-new-learning-modes-take-on-chatgpts-study-mode-heres-what-they-do) (exact attribution of this critique not verified)
- **Claude Code output styles**: "Explanatory" adds educational "Insight" blocks while it works; "Learning" adds the Insights **and hands the learner small pieces of code to write**, marked with `TODO(human)` comments, while Claude handles routine implementation. When the learner says they are done, Claude gives one Insight about their code and continues. Learning produces longer responses (more output tokens). — [Claude Code docs: output styles](https://code.claude.com/docs/en/output-styles)
- Docs conflict on how to switch: the English page mentions `/output-style <style>`; the Japanese page says the standalone command was removed in v2.1.91 in favour of `/config`. — [EN docs](https://code.claude.com/docs/en/output-styles); [JA docs](https://code.claude.com/docs/ja/output-styles)

**Gemini Guided Learning (LearnLM)**
- Announced 6 August 2025; powered by LearnLM, Google's models fine-tuned for learning. — [Google blog](https://blog.google/outreach-initiatives/education/guided-learning/)
- Google's description: step-by-step breakdowns adapted to the learner; "probing, open-ended questions"; "focusing on the process, not just the answer"; **multimodal responses with images, diagrams, videos and interactive quizzes**; a judgment-free space; and **a dedicated link teachers can post in Google Classroom** to open Gemini straight into Guided Learning. — [Google blog](https://blog.google/outreach-initiatives/education/guided-learning/)
- Reviewers report that Gemini can lay out a **study plan** for a topic before walking through each step, and offers **multiple starting points** so learners pick the angle that fits their level; learners can upload slides/PDFs to generate quizzes. — [Tom's Guide](https://www.tomsguide.com/ai/google-gemini/google-geminis-guided-learning-feature-makes-ai-actually-check-if-you-understand-heres-how-it-works); [TechRadar](https://www.techradar.com/ai-platforms-assistants/gemini/i-learned-all-about-cheese-with-geminis-guided-learning-feature-and-it-was-so-easy-im-thinking-of-making-my-own-cheese) (via search summary)
- A Tom's Guide review notes it occasionally loses track of the conversation or misreads responses. — [Tom's Guide](https://www.tomsguide.com/ai/google-gemini/google-geminis-guided-learning-feature-makes-ai-actually-check-if-you-understand-heres-how-it-works)

### Inferences
- **"You write this line" (Claude Code TODO(human)) is the most distinctive pattern here and is not in IMPROVEMENTS.md.** For Dev Mate: in Debug/Mentor mode, reply with a working skeleton where the one or two lines that embody the concept are left as `# TODO(you): ...`; the learner fills them in, sends them back, and gets one "Insight" about their own code. It sits between "Hint" and "Full solution" on the hint ladder and is cheap (prompt + a code-block renderer that highlights TODO lines).
- **"Insight" callouts**: a short, visually distinct "Why this matters" box (like Dev Mate's `.care-line`, but for concepts) is a cheap way to surface the learning point without lengthening the reply.
- **Study plan with chosen starting point (Gemini)**: a "Learn a topic" entry where Dev Mate proposes a 4–6 step plan and 2–3 starting points as chips. Differs from follow-up chips (which come after a reply) and from the concept tracker (which is retrospective).
- **Diagrams in replies**: Gemini's multimodal answers suggest rendering Mermaid diagrams (e.g. call stacks, memory boxes, request flows) from fenced ```mermaid blocks. Low effort if the Markdown renderer gains a Mermaid plugin.
- **Self-set "study hours"**: ChatGPT's parent/admin-only feature could be offered to the learner themselves: "During 7–10pm, start chats at Hint level." A commitment device, not a lock, which fits the IMPROVEMENTS warning that roadblocks drive learners to general chatbots.
- **Mode-preset deep links (Gemini's Classroom link)**: `/new?mode=debug&level=hint&prompt=...` links a teacher or a README can share. Smaller than classroom mode and useful before it.
- All three are prompt-level toggles that learners can leave in one click; Dev Mate's planned hint ladder with code-side enforcement is a real point of difference worth marketing.

### Gaps
- Could not confirm whether ChatGPT's planned "goal setting and progress tracking across chats" shipped by Dec 2026.
- Did not find detailed, current (late 2026) changes to Claude.ai learning mode or Gemini Guided Learning beyond the 2025 launches; whether they are still live under the same names was not re-verified.
- Did not research ChatGPT/Gemini free-for-students offers.

## 2. Coding-education platforms with AI (Boot.dev, Scrimba, freeCodeCamp, Exercism, DataCamp, Replit, GitHub Copilot, Brilliant, Mimo, Sololearn, JetBrains Academy/Hyperskill)

### Takeaway
Most platforms attach AI to their own exercises rather than offering open chat: Boot.dev (Socratic "Boots" plus AI-generated, **execution-verified** practice challenges), Scrimba (real-time feedback on challenge solutions that learners can dispute), JetBrains (two-level next-step hints in the IDE), DataCamp ("Fix Error" that fixes and explains), Mimo/Sololearn (AI tutor and "Explain My Answer"/"Find My Mistake" on paid tiers). Exercism stays human-first but scales mentor feedback with automated analyzers and "representers" that reuse feedback across equivalent solutions. The best design to borrow is Boot.dev's challenge pipeline (personalised, seeded by hand-written examples, run before serving, skip-with-reason feedback).

### Cited Findings
**Boot.dev**
- Boots is Boot.dev's AI tutor; it answers questions about the current lesson Socratically, with hints rather than solutions. Boot.dev's About page says AI can quickly become a crutch. — [tooldirectory.ai review (Jul 2026)](https://tooldirectory.ai/tools/boot-dev); [Boot.dev About](https://boot.dev/about) (via search summary)
- A third-party listing says **using Boots carries an in-game penalty** (Boot.dev is gamified). Not confirmed on an official page. — search summary of [EveryDev](https://www.everydev.ai/tools/boot-dev)
- In January 2024 Boots was extended from code-completion and multiple-choice lessons to all lesson types, including tasks done on the learner's own machine. — [Boot.dev Beat, Jan 2024](https://boot.dev/blog/news/bootdev-beat-2024-01) (via search summary)
- **Training Grounds** (launched 27 Aug 2025): on "Next Challenge" the system (1) reviews completed courses, recent topics, areas of struggle and **spaced-repetition timing**; (2) picks topic, difficulty and type; (3) pulls **existing hand-written challenges of the same type as examples**; (4) generates a new challenge with an LLM (GPT-5 or Claude Sonnet 4 at the time); (5) **runs it on Boot.dev's backend to confirm it is valid and has a correct solution**; (6) adjusts it from the run results, then serves it. Generation took about 45 seconds; some output is admitted "AI slop"; learners can **skip with a reason**, and the system generates fewer like it; solutions are available if still stuck. — [Boot.dev blog](https://www.boot.dev/blog/news/training-grounds-launch)
- Pricing conflict: EveryDev lists $59/month monthly (with Boots included, 30-day money-back); SourceForge lists from $21.42/month (likely annual). Not verified on the official pricing page. — [EveryDev](https://www.everydev.ai/tools/boot-dev); [SourceForge](https://www.sourceforge.net/software/product/Boot.dev)

**Scrimba**
- "Instant Feedback" checks challenge solutions in real time and gives directional guidance rather than full answers; **learners can dispute incorrect feedback**. (Partly from Scrimba's own articles: vendor claim.) — [Scrimba: Best AI tools and courses](https://scrimba.com/articles/best-ai-tools-and-courses-for-learning-to-code/) (via search summary)
- Pro pricing most often reported as $24.50/month billed annually ($294/yr) or $49 monthly; free plan includes intro courses, intro scrims of Pro courses and community access. — [toolradar](https://toolradar.com/tools/scrimba/pricing); [G2](https://www.g2.com/products/scrimba/pricing) (via search summary)
- Older human code-review channel (Bootcamp `/review` in Discord), with a 2022 Trustpilot complaint about a 4-reviews-per-month cap; current status unknown. — [Trustpilot](https://ca.trustpilot.com/review/www.scrimba.com?page=4) (via search summary)

**Exercism**
- Mentoring is primarily **human and free**: volunteers review solutions. A claim of "AI mentorship" (AlgoCademy) is not corroborated elsewhere. — [Boot.dev Codecademy alternatives](https://www.boot.dev/blog/education/code-academy-alternatives); [AlgoCademy](https://algocademy.com/blog/top-10-coding-platforms-with-ai-tutoring-revolutionizing-programming-education/) (via search summary)
- Automation: **analyzers** run static analysis and give "mentor-style commentary"; **representers** normalise a solution so a new submission can be matched to earlier equivalent ones and **mentor feedback reused** (shown in an "automation" tab). — [Exercism docs: analyzer interface](https://github.com/exercism/docs/blob/9ebe9ee22670251f0e71dee99cfd30d14f0bc7af/building/tooling/analyzers/interface.md); [Exercism forum](https://forum.exercism.org/t/can-i-see-somewhere-all-the-representer-comments-created-by-other-mentors/4213); [Gleam track build page](https://exercism.org/tracks/gleam/build)

**JetBrains Academy plugin / Hyperskill**
- JetBrains Research built AI next-step hints into the open-source JetBrains Academy plugin with **two levels: a textual hint and a code hint**, for when a learner doesn't know what to do next or **has a failing test**; Python and Kotlin. The approach combines LLMs with static analysis. — [JetBrains Education blog (Jun 2025)](https://blog.jetbrains.com/education/2025/06/02/ai-hints-plugin/); [arXiv 2410.09268](https://arxiv.org/html/2410.09268v1)
- JetBrains published research on how students actually used the hints (Feb 2026), but the page returned 403 so its findings are not included. — [JetBrains Research](https://blog.jetbrains.com/research/2026/02/how-ai-powered-hints-used/)
- Whether Hyperskill's web platform exposes the same hints was not confirmed.

**DataCamp**
- In DataLab (notebooks), a failing cell shows **"Fix Error"** (some pages: "Fix & Explain"): the assistant proposes a correction and explains the mistake, pitched as helping learners avoid repeating it (vendor claim). Group admins can turn the assistant off. Docs say free (Starter) users get **15 lifetime AI requests**, Premium unlimited (may be outdated). — [DataLab docs](https://datalab-docs.datacamp.com/work/ai-assistant); [DataCamp blog](https://www.datacamp.com/blog/data-to-insights-datcamp-workspace-ai-assistant) (via search summary)

**Mimo and Sololearn (mobile-first)**
- Mimo: AI tutor built into lessons that explains errors in plain language; the free plan is mobile-only with **limited AI tutor credits**; AI app-building is a Max-plan feature (Pro with limits). — [Mimo: who is Mimo for (May 2026)](https://mimo.org/blog/who-is-mimo-for); [Google Play](https://play.google.com/store/apps/details?id=com.getmimo) (vendor pages)
- Sololearn's AI teacher is **"Kodie"**, with **"Explain My Answer"** and **"Find My Mistake"** tools, reportedly on the Max plan. Source is Mimo, a competitor; not confirmed on a Sololearn page. — [Mimo vs Sololearn](https://mimo.org/blog/mimo-vs-sololearn)

**GitHub Copilot for students**
- Verified students get a free **Copilot Student** plan (unlimited code completions vs 2,000/month on Copilot Free); eligibility is re-checked monthly; free Copilot Pro now goes to teachers and some maintainers, not students. Third-party sources disagree on the plan-change date (12 vs 13 March 2026) and one cites 200 monthly credits for premium features. Not verified on GitHub's own pages. — [Agentdex](https://agentdex.app/blog/copilot-student/); [kipt.me](https://kipt.me/guides/copilot-free); [Campus Communo (Sep 2026)](https://blog.campuscommuno.com/2026/09/github-copilot-student-2026-free-ai-coding.html)

**freeCodeCamp, Replit, Brilliant, Codecademy**
- freeCodeCamp: sources conflict; one says it has a basic AI hint system on some exercises, Scrimba says it has no AI feedback. — search summary of [Stratilyze](https://stratilyze.com/best-ai-tools-for-learning-to-code/) and [Scrimba](https://scrimba.com/articles/best-ai-tools-and-courses-for-learning-to-code/)
- Replit, Brilliant: not researched (see Gaps).

### Inferences
- **Better design for "Practice exercises" (already in IMPROVEMENTS)**: copy Boot.dev's pipeline. Seed generation with a small set of hand-written examples per concept; **run the generated solution and tests (Pyodide/iframe, which IMPROVEMENTS already proposes) before showing it**; let learners skip with a reason and feed that back; schedule review with the concept tracker. "Verified before served" is the key difference from a plain "give me a similar problem" prompt.
- **Dispute the tutor (Scrimba)**: a "This is wrong" / "I think my code is right" action that asks the model to re-check (ideally by running the code) and records the dispute. Different from thumbs-down: it is a learning moment (defending your answer) and a correctness check.
- **Known-mistake library (Exercism representers)**: cluster recurring beginner errors (e.g. `IndexError` from `range(len(x)+1)`, `undefined is not a function`) and attach a reviewed, high-quality explanation that is injected into the prompt or shown as a vetted card. Cuts cost, improves consistency, and gives a place for human-curated content.
- **Two-tier hint on test failure (JetBrains)**: when in-browser run fails, offer "Text hint" first and "Code hint" second, which maps onto the hint ladder but is triggered by a concrete failure rather than a chat request.
- **Named one-tap actions (Sololearn "Find My Mistake"/"Explain My Answer", DataCamp "Fix & Explain")**: beginners respond to verbs on buttons more than to modes. Dev Mate's four modes could also surface as action buttons on pasted code/errors.
- **Penalty vs no-guilt**: Boot.dev reportedly penalises AI help in its game economy; IMPROVEMENTS argues against guilt mechanics. Dev Mate can position "asking for help is free" as a deliberate contrast, while the hint ladder still nudges toward less help.

### Gaps
- Replit (Agent, education/Teams for Education status), Brilliant's AI features, and Codecademy changes since the existing doc were not researched in this pass.
- Boot.dev's official pricing and the "in-game penalty" for Boots were not confirmed on official pages.
- Sololearn's feature list comes only via competitor (Mimo) content.
- freeCodeCamp's AI features remain unconfirmed (conflicting third-party sources).
- JetBrains' Feb 2026 study of hint usage could not be read (403).

## 3. Where learners get help (IDE, browser, Discord, mobile) and adjacent features (roadmaps, mock interviews, voice, code visualisers, community, dashboards, certificates), plus business models and learner complaints

### Takeaway
Tutors meet learners in the IDE (JetBrains Academy plugin hints, Copilot Student, Claude Code Learning style), on mobile (Mimo, Sololearn), and in community spaces (Boot.dev and Scrimba communities, Exercism volunteers, Python Tutor's "live help"). Two cheap, distinctive borrowings stand out: **Python Tutor's documented URL format for AI assistants** (a "Visualize this" button with no backend work), and a **human-help escape hatch**. Voice and mock-interview tools exist but are mostly from interview-prep vendors, not beginner tutors. Free tiers are usually capped by credits or lifetime requests (Mimo, DataCamp's 15 lifetime requests) while students get Copilot free. I could not find first-hand Reddit/Product Hunt complaint threads in this pass.

### Cited Findings
**Code visualisers**
- Python Tutor (pythontutor.com) visualises execution step by step for Python, Java, C, C++ and JavaScript; it reports 25M+ learners in 180+ countries and 500M+ visualisations (UC San Diego). Its homepage says it combines step-by-step debugging with "personalized AI tutoring"; donors get ad-free and faster AI, teachers get free access. — [pythontutor.com](https://pythontutor.com/); [UC San Diego Today](https://today.ucsd.edu/story/a-uc-san-diego-tool-teaching-code-to-25-million-is-even-more-critical-in-age-of-ai)
- Python Tutor publishes **"Linking to Python Tutor: a guide for AI assistants and tool builders"**: URLs that open a preloaded visualisation (requires `mode=display` and a non-empty `code=` parameter, per a secondary summary). — [pythontutor.com/for-ai-assistants](https://pythontutor.com/for-ai-assistants.html)
- Older versions had a **"Get live help!"** button letting anyone on the site join your session (human peer help). Current status unknown. — [CMU mirror of older version](https://glacier.andrew.cmu.edu/coding-vs-WE/pathrise-python-tutor-master/v5-unity)

**Community and human help**
- Boot.dev's homepage pitches "a community or a Socratic AI tutor" for when you're stuck. — [boot.dev](https://boot.dev/about) (via search summary)
- Exercism's free volunteer mentoring (see §2). — [Exercism mentoring FAQs](https://github.com/exercism/website-copy/blob/master/pages/mentoring_faqs.md)

**Mock interviews and voice**
- Educative's AI Mock Interviews let candidates respond "through code, diagram, or voice" with a free trial challenge. — [Educative](https://educative.io/blog/launch-coding-career-ai-mock-interviews) (vendor)
- SyntaxNext: voice-based coding mocks on LeetCode-style problems with "a human-like voice, live feedback, and transcripts" (vendor listing). — [Product Hunt](https://www.producthunt.com/products/syntaxnext)
- Google Interview Warmup is a free, widely cited beginner pick, but targets general/behavioural answers more than coding. — [igotanoffer](https://igotanoffer.com/en/advice/best-ai-mock-interview-sites) (via search summary)
- Most of these listings are vendor-written listicles (e.g. dev.to posts by Final Round AI and Mockif). — [dev.to](https://dev.to/finalroundai/10-best-coding-interview-practice-tools-for-2026-1f1o)

**IDE / mobile placement**
- JetBrains Academy plugin hints live inside the IDE (see §2). — [JetBrains](https://blog.jetbrains.com/education/2025/06/02/ai-hints-plugin/)
- Claude Code's Learning style teaches inside a real project in the terminal (see §1). — [Claude Code docs](https://code.claude.com/docs/en/output-styles)
- Mimo's free plan is mobile-only. — [Mimo](https://mimo.org/blog/who-is-mimo-for)

**Business models and limits**
- ChatGPT Study Mode launched on the Free plan as well as paid plans. — [OpenAI](https://openai.com/index/chatgpt-study-mode/)
- Mimo: limited AI tutor credits on free; more on Pro; full AI on Max. — [Mimo](https://mimo.org/blog/who-is-mimo-for)
- DataCamp DataLab: 15 lifetime AI requests on free, unlimited on Premium (docs, possibly outdated). — [DataLab docs](https://datalab-docs.datacamp.com/work/ai-assistant)
- GitHub Copilot Student: free for verified students, monthly re-verification. — [Agentdex](https://agentdex.app/blog/copilot-student/)
- Boot.dev and Scrimba bundle AI help in paid subscriptions (~$25–59/month, conflicting figures, §2). — [EveryDev](https://www.everydev.ai/tools/boot-dev); [toolradar](https://toolradar.com/tools/scrimba/pricing)

**Learner complaints**
- Recurring concerns in educator/blog sources: AI gives too much away (a Penn State teaching post says its tutor prompt was "providing too much information"); fast AI suggestions create an "illusion of competence" (JetBrains Academy). — [PSU](https://sites.psu.edu/kent/2024/10/30/chatgpt-prompt-for-tutoring); [JetBrains Academy on DEV](https://dev.to/julia_jetbrains-academy/learning-to-think-in-an-ai-world-5-lessons-for-novice-programmers-57m8)
- Product-specific complaints found: Gemini Guided Learning sometimes loses track or misreads replies (Tom's Guide); Boot.dev Training Grounds produces occasional "AI slop" and ~45s waits (Boot.dev's own admission); learning modes are one click from being switched off (coverage of Claude learning mode); Scrimba review caps (2022 Trustpilot). — sources as cited above

### Inferences
- **"Visualize" button on Python/JS code blocks** linking to Python Tutor with the code preloaded: probably the cheapest high-value feature in this whole list (a URL builder; no backend). Pairs naturally with predict-then-run. Check Python Tutor's terms and code-length limits first.
- **"Ask a human" escape hatch**: Dev Mate has no human in the loop. Options, cheapest first: a "Get help from people" link that formats the chat as a well-structured r/learnprogramming / Discord / Stack Overflow question (title, what I tried, minimal code, error); later, opt-in peer review of shared chats. Teaching beginners how to ask a good question is itself a skill.
- **Interview mode (5th mode)**: a structured mock interview (one problem, timer, think-aloud, rubric feedback at the end). Voice is optional and more expensive; Gemini Live / speech-to-text could add it later. Relevant mainly to learners whose goal is "job" in the learner profile.
- **Credit-style free tier**: competitors cap free AI by credits/lifetime requests rather than per-minute limits. IMPROVEMENTS already proposes a daily quota; competitor norms suggest showing it as visible credits, with a more generous allowance at low help levels (cheaper prompts) as a gentle nudge toward hints.
- **IDE/Discord reach**: no evidence gathered that small tutors succeed with Discord bots; a VS Code extension or Discord bot is likely a large effort for a small team. Lower priority than in-app features.

### Gaps
- **No first-hand Reddit (r/learnprogramming), Hacker News or Product Hunt review threads were found** in this pass; complaint findings come from educator blogs, reviews and vendor admissions. A targeted Reddit search is needed.
- VS Code extensions aimed at beginners (other than Copilot) and Discord tutor bots were not researched.
- Learning roadmaps (e.g. roadmap.sh-style AI roadmaps), progress dashboards and certificates were not researched specifically; only Boot.dev's spaced-repetition-driven challenges and ChatGPT's planned progress tracking touch this.
- Khanmigo/CS50 Duck pricing is in IMPROVEMENTS.md and was not re-checked; Replit, Brilliant and Codecademy pricing not researched.
- Python Tutor's current AI-help feature (name, limits, pricing) not confirmed in detail.
