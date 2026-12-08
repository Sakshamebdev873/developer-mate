# Learning science for Dev Mate: evidence-based techniques from computing education research not yet in docs/IMPROVEMENTS.md

Scope note: docs/IMPROVEMENTS.md already proposes a hint ladder, check-my-understanding quizzes, explain-it-back, predict-then-run, learner profile, learned recaps, concept tracker, practice exercises, spaced review and in-browser code running. The notes below cover techniques it does not, plus new evidence or design detail for a few it does (marked "ADDS TO"). Evidence strength labels: **Strong** = multiple controlled studies or one large RCT; **Moderate** = a few controlled studies, small-to-mid samples, or one research group; **Weak** = small/think-aloud/preference studies or mixed results.

Research method caveat: ~28 searches/fetches. Several PDFs (Loksa 2016, Kestin 2025) could not be text-extracted, and paywalled pages (ScienceDirect, Nature) returned 403/redirects, so some figures come from abstracts and search-result summaries rather than full text. These are flagged.

## 1. Parsons problems (code-rearrangement puzzles), including LLM-generated, adaptive and faded variants

### Takeaway
Adaptive Parsons problems are a **moderate-evidence** technique: they produce about the same learning as writing code but in less time, and they work as scaffolding when a learner is stuck. LLMs can now generate them on the fly from the learner's *own broken code* (CodeTailor), and learners find that more engaging than being handed an LLM solution. This is the single most "chat-native" technique missing from IMPROVEMENTS.md: it is a middle rung between "hint" and "full solution".

### Cited Findings
- Ericson and colleagues (ICER 2018) report adaptive Parsons problems are "a more efficient, but just as effective, form of practice as writing the equivalent code." — [Evaluating the Efficiency and Effectiveness of Adaptive Parsons Problems (bibsonomy record)](https://www.bibsonomy.org/bibtex/2b2617611446ed22e870de6f4d75f9ab8/brusilovsky); [Ericson slides, Uppsala](https://www.it.uu.se/research/group/upcerg/events/CompetenciesAI/EricsonSlides.pdf)
- In a first experiment students learned equal amounts across conditions; in a later one, students who did Parsons and adaptive Parsons problems learned the most. — [Ericson et al., par.nsf.gov](https://par.nsf.gov/servlets/purl/10432947)
- Caveat: efficiency advantage disappears when the Parsons solution is uncommon/unusual (Haynes-Magyar thesis); some students with prior experience reacted strongly negatively to Parsons problems. — [Haynes-Magyar thesis, U. Michigan Deep Blue](https://deepblue.lib.umich.edu/handle/2027.42/174559)
- Hou, Ericson & Wang (ICER 2022): offering a Parsons puzzle as on-demand scaffolding *during* a write-code problem significantly reduced time to solve, with no significant difference in learning. — [Hou et al. ICER 2022 PDF](https://web.eecs.umich.edu/~xwanghci/papers/ICER22.pdf)
- CodeTailor (Hou, Wu, Wang, Ericson, L@S 2024): an LLM turns a struggling student's incorrect code into a personalized Parsons puzzle; distractor blocks come from the student's own incorrect lines. Technical evaluation on prior incorrect student code showed correct, personalized, concise puzzles. In a study with **18 novices**, participants rated it more engaging than receiving an LLM-generated solution, and most preferred it for learning. — [CodeTailor, arXiv 2401.12125](https://arxiv.org/html/2401.12125v3)
- Follow-up: adding multiple levels of LLM-generated textual explanations to CodeTailor's personalized Parsons problems (SIGCSE 2024 poster). — [par.nsf.gov 10510499](https://par.nsf.gov/servlets/purl/10510499)
- PuzzleMakerPy (del Carpio Gutierrez, Denny, Luxton-Reilly, 2024): GPT-3.5 generates Parsons problems customized to learner-chosen contexts (interests) and programming concepts, motivated by the cost of hand-authoring many problems. — [Automating Personalized Parsons Problems, arXiv 2404.10990](https://arxiv.org/html/2404.10990v1)

### Inferences
- **Chat feature: "Puzzle it" rung on the hint ladder.** In Debug mode, between *Hint* and *Show me how*, Dev Mate can return the correct fix as shuffled lines (plus 1–2 distractors drawn from the learner's own buggy lines, CodeTailor-style) rendered as a drag-to-order card. Gemini structured output: `{blocks:[{code, indent}], distractors:[...], solution_order:[...]}`. Validate server-side that the ordered blocks equal the reference solution (and, with Pyodide, that it runs).
- **Practice exercises (ADDS TO §3.1):** "Give me a similar problem" could offer a Parsons version first for beginners (faster, equally effective per Ericson), and a write-code version for "comfortable" learners — consistent with the finding that experienced learners dislike Parsons problems.
- **Adaptivity cheaply:** Ericson's adaptive Parsons remove distractors or combine blocks after failed attempts; this maps to a "make it easier" button on the card.
- **Personal contexts (PuzzleMakerPy):** use the learner-profile goal/interests (cricket scores, Bollywood playlists, college timetable) as problem context.
- Keep Parsons solutions conventional; the evidence says the advantage disappears for unusual solutions, so prompt Gemini for the "most standard beginner solution".

### Gaps
- Faded Parsons problems (Weinman et al., CHI 2021, where blanks are gradually introduced into Parsons blocks) were not retrieved this session; effect sizes unverified.
- No controlled learning-outcome RCT for CodeTailor beyond n=18 preference/engagement was found; post-test gains for LLM-generated Parsons are not established.
- Exact effect sizes for the 2018 Ericson efficiency study not retrieved (full text not read).

## 2. Program visualization / step-through execution and notional machines

### Takeaway
**Moderate, older evidence** that program visualization helps novices, with the consistent caveat that *engagement* (the learner doing something, e.g., predicting the next state or drawing memory) matters more than passively watching. Explicit tracing strategies (memory tables) have small controlled wins. The specific representation (concrete vs abstract) matters less than expected. No study found pairing an LLM tutor with step-through diagrams.

### Cited Findings
- Sorva, Karavirta & Malmi's review of generic program-visualization systems for intro programming (ACM TOCE 2013): evaluation results "largely support the use of program visualization in introductory programming education, but research to date is insufficient for drawing more nuanced conclusions with respect to learner engagement." — [Sorva et al. 2013, doi 10.1145/2490822](https://www.doi.org/10.1145/2490822); [PDF mirror](https://romisatriawahono.net/lecture/rm/survey/software%20engineering/Software%20Architecture/Sorva%20-%20Generic%20Program%20Visualization%20Systems%20for%20Introductory%20Programming%20-%202013.pdf)
- Engagement taxonomy lineage: Naps et al. 2002 original engagement taxonomy, refined by Myller et al. 2009 and Sorva et al. 2013 (levels from "no viewing" → viewing → responding → changing → constructing → presenting). — [Sorva 2013 PDF mirror](https://romisatriawahono.net/lecture/rm/survey/software%20engineering/Software%20Architecture/Sorva%20-%20Generic%20Program%20Visualization%20Systems%20for%20Introductory%20Programming%20-%202013.pdf); [secondary review (seminar PDF)](https://www.pmfst.unist.hr/istrazivanje-u-edukaciji/wp-content/uploads/2019/09/seminar_i_marin_aglic_cuvic.pdf)
- A secondary review of software visualization for novices concluded existing visualizations often "failed to engage students effectively", while engagement correlates with positive academic outcomes. — [seminar review PDF](https://www.pmfst.unist.hr/istrazivanje-u-edukaciji/wp-content/uploads/2019/09/seminar_i_marin_aglic_cuvic.pdf)
- Explicit tracing strategy with an external memory table per method call: students scored on average **15% higher** than control on tracing problems (p<0.05). (Attribution from search snippet to the Xie/Ko tracing-strategy paper; confirm in full text.) — [Xie et al., explicit tracing strategy PDF](https://faculty.washington.edu/ajko/papers/Xie2018TracingStrategies.pdf)
- Sketching while tracing acts as scaffolding that reduces working-memory load and makes changing program state visible. — [Cunningham et al., sketching and tracing](https://gvu.gatech.edu/sites/default/files/related_project_files/p164-cunningham.pdf)
- ICER 2023 (Chiarelli, Markova, Muldner): concrete "computer" notional-machine representation vs abstract table representation (Study 1, N=44), then fading between representations (Study 2, N=49). Students learned in both studies, but representation type did **not** significantly affect learning. — [ICER 2023 program page](https://icer2023.acm.org/details/icer-2023-papers/23/Evaluating-the-Utility-of-Notional-Machine-Representations-to-Help-Novices-Learn-to-C)
- Critique: Python Tutor gives precise memory traces but does not help learners abstract what the computation is *about* (multi-view visualization work). — [From Code to Concept: multiple coordinated views, arXiv 2509.26466](https://arxiv.org/pdf/2509.26466)
- AI-specific: Kazemitabaar et al.'s "Trace-and-Predict" technique (learner steps through AI-generated code line by line on a sample input, predicting variable values at key steps) was one of the two most balanced of seven engagement techniques in a study with **82 participants**. — [Kazemitabaar et al., arXiv 2410.08922](https://arxiv.org/html/2410.08922v1)

### Inferences
- **Chat feature: "Trace it with me" card.** After an Explain answer with a short snippet, Dev Mate shows a variable table (Pyodide can produce the real trace via `sys.settrace`; LLM only for narration). The learner fills in the next row before it is revealed. This is the "responding" level of the engagement taxonomy and differs from predict-then-run (which predicts only final output) by asking for intermediate state.
- Since representation type matters less than engagement (ICER 2023), a simple table of variables per step is enough; a full Python Tutor-style heap diagram is a nice-to-have, not a requirement.
- Pair the trace with a one-line "what is this code *for*?" question to counter the Python Tutor critique (precise trace but no abstraction) — this links to EiPE (section 6).

### Gaps
- PLTutor (Nelson, Xie, Ko, ICER 2017) is a relevant step-through tutor; its outcome numbers were not retrieved this session. — lead: [Nelson 2017 PLTutor PDF](https://faculty.washington.edu/ajko/papers/Nelson2017PLTutor.pdf)
- No study found on Python Tutor learning outcomes specifically, nor on LLM-narrated step-through visualization.

## 3. LLM-enhanced programming error messages

### Takeaway
**Mixed evidence, sensitive to context.** The original Leinonen et al. (SIGCSE 2023) found LLM explanations can be more interpretable than raw compiler messages. One very large RCT (n=8,762) found real-time GPT error messages reduced repeated errors by 23.5%. But a careful within-subjects study (n=106) found GPT-4 explanations beat compiler messages on only 1 of 6 tasks and expert handwritten messages beat both, and another RCT found benefits vanished once LLM help was removed. Format and context matter: very abstract hints mislead; hints with a concrete code example and in-line comments help.

### Cited Findings
- Leinonen et al., *Using Large Language Models to Enhance Programming Error Messages*, SIGCSE 2023 (pp. 563–569, doi 10.1145/3545945.3569770): Codex (code-davinci-002) explained Python error messages and suggested fixes; LLM-enhanced messages "can sometimes" outperform originals on interpretability and actionability. — [arXiv 2210.11630](https://arxiv.org/abs/2210.11630v1); [Aalto repository](https://aaltodoc.aalto.fi/items/000ca8ae-5a30-4b30-a868-c0d4d692604e)
- Wang & Mitchell (Stanford), *A Large Scale RCT on Effective Error Messages in CS1*, SIGCSE 2024 (best paper): **8,762 students** in an open online intro course, comparing several error-message types including real-time GPT messages. GPT messages were most helpful; students repeated an error **23.5% less** often on the next attempt; no significant differences by socioeconomic/demographic background. — [Stanford HAI summary](https://hai.stanford.edu/research/a-large-scale-rct-on-effective-error-messages-in-cs1); [SIGCSE 2024 program](https://sigcse2024.sigcse.org/details/sigcse-ts-2024-Papers-1/190/A-Large-Scale-RCT-on-Effective-Error-Messages-in-CS1)
- Santos, Becker et al., *Not the Silver Bullet: LLM-enhanced Programming Error Messages are Ineffective in Practice* (2024): within-subjects, **106 novices**, six buggy C programs, each randomly assigned compiler message / expert handwritten explanation / GPT-4 explanation. GPT-4 beat compiler messages on time-to-fix in only **1 of 6** tasks; handwritten explanations beat both on objective and subjective measures. — [arXiv 2409.18661](https://arxiv.org/abs/2409.18661)
- A randomized trial with **257 CS1 students** at a European university on LLM compiler-error feedback and persistence found benefits disappeared when LLM feedback was removed (no significant group differences afterwards); Pankiewicz & Baker ran an RCT with **248 students** on GPT-4o compiler-error feedback. (Both from search summaries; exact URL mapping not verified.) — [arXiv 2507.05305](https://arxiv.org/html/2507.05305v1); [arXiv 2408.02378](https://export.arxiv.org/pdf/2408.02378)
- Format: LLM Hint Factory think-aloud (n=12 novices, four hint levels from general natural language to concrete code): high-level natural-language hints alone were "helpless or even misleading", especially for next-step or syntax questions; adding lower-level hints such as code examples with in-line comments supported students better. — [arXiv 2404.02213](https://arxiv.org/abs/2404.02213)
- Context-aware, compiler-integrated LLM explanations (DCC Help, Taylor et al., SIGCSE 2024) exist as a deployed design. — [search summary listing; see arXiv 2409.18661 related work](https://arxiv.org/abs/2409.18661)

### Inferences
- **Chat feature: structured "Error card"** in Debug mode (beyond IMPROVEMENTS' smart paste): fixed sections — *What the error means (1 sentence, plain language)* → *Where (line, the exact token)* → *Why it probably happened in your code* → *A tiny example of the same mistake and its fix, with in-line comments* (not the learner's full fix) → hint ladder button. This follows the Hint Factory finding that concrete annotated examples beat abstract text, while keeping the learner's own fix theirs.
- **Curated handwritten explanations win**: Santos et al. found expert-written messages best. Dev Mate could ship a small hand-written library for the 30–50 most common beginner Python/JS errors (NameError, IndentationError, `undefined is not a function`, off-by-one IndexError) and inject the matching entry into the prompt (retrieval), letting Gemini personalize around it.
- **Measure "repeat error rate"** like Wang & Mitchell: if the in-browser runner (§3.2) logs error types, Dev Mate can track whether the same error recurs — a better learning metric than thumbs-up.
- Risk: dependence. The 257-student trial suggests gains may not persist without the tool; fade the error card's detail as the same error type recurs ("You've seen this one before — what do you think it means?").

### Gaps
- The full Wang & Mitchell paper (exact message formats compared, effect sizes beyond 23.5%) not read.
- Leinonen 2023 quantitative details (share of correct explanations/fixes) not retrieved.
- The URL-to-study mapping for the 257- and 248-student RCTs is from search summaries and should be verified.

## 4. Worked examples, subgoal labels, faded worked examples

### Takeaway
**Moderate-to-strong evidence** (one research program, many replications) that subgoal-labeled worked examples improve novice problem solving and reduce performance variance, with a small effect at the course level. LLM-generated worked examples are being evaluated (Jury et al. 2024) and AI TAs that help learners *construct* subgoals are being explored, but outcome data are thin. Subgoal labels are cheap to generate and render in chat.

### Cited Findings
- Across Morrison/Margulieux/Guzdial studies, subgoal labels improved problem-solving performance in text-based and block-based programming, with an aggregated paper pointing to a fairly stable effect size. — [par.nsf.gov 10171483](https://par.nsf.gov/servlets/purl/10171483)
- Morrison, Margulieux & Guzdial (2015) compared no labels vs given labels vs learner-generated labels; results on learner-generated labels were mixed, prompting a replication with a different population. — [par.nsf.gov 10171487](https://par.nsf.gov/servlets/purl/10171487); [par.nsf.gov 10171482](https://par.nsf.gov/servlets/purl/10171482)
- Course-level study (Margulieux, Morrison, Decker 2020, *Int. J. STEM Education*): students given subgoal-labeled examples performed better on early assessments with lower variance (fewer students failing); a small effect on exam totals. — [Springer PDF](https://link.springer.com/content/pdf/10.1186/s40594-020-00222-7.pdf)
- Proposed mechanism: labels group steps into functional chunks, reducing extraneous cognitive load. — [Raspberry Pi Foundation seminar paper](https://www.raspberrypi.org/app/uploads/2020/07/Using-subgoal-labels-to-reduce-cognitive-load-in-introductory-programming.pdf)
- Margulieux pairs subgoal-labeled worked examples with self-explanation and warns that too much scaffolding can hurt as much as too little. — [escholarship](https://escholarship.org/content/qt35z8842x/qt35z8842x.pdf)
- Incomplete (partially faded) worked examples with self-explanation prompts may improve learning efficiency; students often do not engage actively with full worked examples. — [NCSU dissertation](https://repository.lib.ncsu.edu/server/api/core/bitstreams/8f0d5932-a8a4-41e5-9eea-a9f26dac9efa/content)
- LLM/AI: an AI TA that helps novices decompose tasks into subgoals, compared with a human TA (between-subjects, **n=20**, 4 tasks): AI-TA learners solved faster and attempted more tasks; authors frame learner-constructed subgoals as an alternative to passive pre-defined labels. — [arXiv 2309.10419](https://arxiv.org/html/2309.10419v1); [CEUR workshop paper](https://ceur-ws.org/Vol-3840/L3MNGET24_paper5.pdf)
- Jury, Lorusso, Leinonen, Denny & Luxton-Reilly, *Evaluating LLM-generated worked examples in an introductory programming course*, ACE 2024 (findings not retrieved). — [crossref record](https://api.crossref.org/works/10.1145%2F3641555.3705195)

### Inferences
- **Chat feature: subgoal-labeled answers.** In Mentor/Explain mode, require code walkthroughs as labeled chunks ("1. Get input", "2. Validate", "3. Loop over items", "4. Accumulate result") with the code under each label. Cheap (prompt + structured output), low-risk, and supported by the most consistent evidence in this list.
- **Faded worked example sequence:** for "Give me a similar problem" (ADDS TO §3.1), return (a) a full labeled example, (b) the same structure with the last subgoal's code blank, (c) only the labels — learner fills code. This is a concrete, evidence-based progression for the existing Practice exercises feature.
- **Learner-generated labels**: occasionally ask "What would you call this chunk?" — but evidence on generated labels is mixed, so make it optional.

### Gaps
- No effect sizes retrieved for the subgoal-label studies (full texts not read).
- No RCT on LLM-generated subgoal labels for novices found.

## 5. Rubber-duck debugging, self-explanation prompts, metacognitive scaffolds ("plan before you code")

### Takeaway
Explicit metacognitive scaffolding is among the most relevant gaps: Loksa et al. (CHI 2016) found teaching explicit problem-solving stages plus prompts made learners more productive, more independent and more self-efficacious. Self-explanation of code has **moderate** controlled support (n=90 RCT). For AI specifically, "Lead-and-Reveal" (code revealed only after the learner articulates each step) best aligned learners' perceived and actual ability (n=82). IMPROVEMENTS.md's "Explain it back" covers post-hoc self-explanation; it does **not** cover *pre*-solution planning or problem-solving stage tracking. No empirical study of rubber-duck debugging as such was found.

### Cited Findings
- Loksa, Ko et al., *Programming, Problem Solving, and Self-Awareness: Effects of Explicit Guidance*, CHI 2016: controlled experiment, **48 high-school learners** across two 2-week web-development camps; intervention = a lecture on problem solving, a physical model of problem-solving stages learners used to track their state, and prompts to describe their progress. The abstract reports increased productivity, independence and programming self-efficacy (search snippet truncated before the growth-mindset result). — [Loksa 2016 PDF](https://faculty.washington.edu/ajko/papers/Loksa2016ProgrammingProblemSolving.pdf); [dblp](https://dblp.org/rec/conf/chi/LoksaKJOMB16)
- The authors' later work summarizes it as promoting "greater problem solving success, but also gains in productivity, self-efficacy and growth mindset". — [Loksa & Ko self-regulation paper PDF](https://faculty.washington.edu/ajko/papers/Loksa2016SelfRegulation.pdf); [Loksa dissertation](https://digital.lib.washington.edu/researchworks/items/2c8e1804-c9fe-4dda-834d-23a1b07f2789/full)
- Self-explanation RCT (**90 university students**): scaffolded self-explanation of worked code examples in an ITS beat reading examples; low-self-efficacy students gained most. — [par.nsf.gov 10518168](https://par.nsf.gov/servlets/purl/10518168)
- Learners rarely self-explain spontaneously; prompted vs self-initiated explanation differ little, implicating the act of explaining as the driver. — [GSU scholarworks](https://scholarworks.gsu.edu/server/api/core/bitstreams/6eae90cc-3245-48aa-b8c6-e562678bdcb8/content)
- Semester study: both in-code commenting (self-explaining) and debugging worked examples helped students with no prior experience. — [par.nsf.gov 10379929](https://par.nsf.gov/servlets/purl/10379929)
- Menu-based / fill-in self-explanations may not be true self-explanation because the learner does not generate the content. — [CSEDM 2021 paper](https://ceur-ws.org/Vol-3051/CSEDM_13.pdf)
- Kazemitabaar, Huang, Suh, Henley & Grossman (CHI 2025, arXiv 2410.08922): seven cognitive-engagement techniques for AI-generated code vs a baseline showing code + explanation. Study 1 (**n=82**): Lead-and-Reveal (AI walks the learner through the problem step by step; code revealed only after the learner articulates reasoning for each step) and Trace-and-Predict were the most balanced; Lead-and-Reveal better aligned perceived and actual ability than baseline and Trace-and-Predict *without increasing cognitive load*. A Study 2 within-subjects comparison with 42 participants is reported by a secondary summary (unverified). — [arXiv 2410.08922](https://arxiv.org/html/2410.08922v1)
- Prather et al. (ICER 2024, cited in IMPROVEMENTS.md) found metacognitive skill determines whether novices benefit from AI — this motivates scaffolding metacognition directly. — [arXiv 2405.17739](https://arxiv.org/abs/2405.17739)
- Related: Kazemitabaar et al. on adding deliberate friction to AI help (IUI 2025). — [AIFriction PDF](https://austinhenley.com/pubs/Kazemitabaar2025IUI_AIFriction.pdf)

### Inferences
- **Chat feature: "Plan first" step (Loksa stages).** When a learner asks Mentor mode to help write something new, Dev Mate's first reply asks them to (1) restate the problem in their words, (2) give one example input/output, (3) sketch steps in plain language — then gives feedback on the plan before any code. A small "Where am I?" stage indicator (Understand → Plan → Code → Test → Reflect) above the composer mirrors Loksa's physical stage model.
- **Chat feature: "Lead-and-Reveal" as a mode option**: the AI asks one subgoal question at a time and reveals the code for that step only after the learner answers. This is the best-evidenced design for AI-generated code specifically, and it is distinct from the hint ladder (which modulates *how much* help, not *who reasons first*).
- **"Duck mode" (rubber-duck debugging):** a Debug sub-mode where Dev Mate only asks questions ("What did you expect line 5 to do? What actually happened?"). No direct empirical evidence for rubber-ducking itself was found, but it operationalizes self-explanation prompting, which does have evidence. Must be learner-chosen (IMPROVEMENTS cites the 132-student guardrails study: forced restriction drives learners away).
- Target the low-self-efficacy learners: the n=90 RCT found they gain most from self-explanation — and they are likely the ones who trigger `[care]`, so `[care]` replies could pair reassurance with one small self-explanation prompt.

### Gaps
- No effect sizes for Loksa 2016 (PDF text not extractable this session); growth-mindset outcome only via the follow-up paper's summary.
- No controlled study of rubber-duck debugging specifically.
- Kazemitabaar Study 2 numbers unverified.

## 6. Code tracing / reading-before-writing and Explain-in-Plain-English (EiPE) graded by LLMs

### Takeaway
EiPE questions ("explain what this code does, in one sentence") are a long-studied measure of code comprehension, and **Code-Generation-Based Grading (CGBG)** makes them automatically gradeable: an LLM writes code from the learner's explanation, and unit tests check it matches the original. This has been deployed in CS1 and works in non-English languages. Evidence of *learning gains* from EiPE practice is weaker than evidence for its validity as an assessment.

### Cited Findings
- EiPE questions ask students to succinctly explain the purpose of a code fragment; widely studied for assessing abstract code comprehension. — [Smith & Zilles, CGBG, arXiv 2311.14903](https://export.arxiv.org/pdf/2311.14903)
- CGBG (Smith & Zilles, SIGCSE 2024): the student's explanation is the prompt to a code-generating LLM; generated code is tested against the original for functional equivalence. — [arXiv 2311.14903](https://export.arxiv.org/pdf/2311.14903)
- Denny, Smith et al. deployed CGBG in a variety of CS1 lab activities ("Explaining Code with a Purpose"), integrating code-comprehension and prompting skills; several students successfully answered in Chinese, suggesting EiPE can become "Explain in Plain *Language*". — [arXiv 2403.06050](https://arxiv.org/html/2403.06050v1)
- Kerslake, Denny, Smith & Leinonen studied student reactions to LLM-generated feedback on EiPE tasks. — [Aalto research portal](https://research.aalto.fi/en/publications/exploring-student-reactions-to-llm-generated-feedback-on-explain-/)
- A known limitation: CGBG cannot distinguish multistructural (line-by-line) from relational (purpose-level) explanations; Smith, Fowler, Denny & Zilles propose automatic classification of comprehension level (SOLO), with a prompt-segmentation method. — [Indic EiPL paper, arXiv 2409.20297](https://arxiv.org/html/2409.20297v1); [arXiv 2503.12216](https://arxiv.org/abs/2503.12216v1)
- Autograding EiPE with AI models has documented challenges (2025). — [Virginia Tech record](https://vtechworks.lib.vt.edu/items/4468fb0c-17f1-4a60-b0cf-fee760b068e6)
- Explicit tracing strategy (memory table) improved tracing scores ~15% (see section 2). — [Xie et al. PDF](https://faculty.washington.edu/ajko/papers/Xie2018TracingStrategies.pdf)

### Inferences
- **Chat feature: "What does this do?" reading drill.** Show 4–8 lines of code; learner writes one sentence; Dev Mate generates code from that sentence (Gemini) and runs both against hidden tests in Pyodide. Pass = their explanation was precise enough. Feedback then nudges from line-by-line ("it loops and adds") to purpose-level ("it sums the even numbers") — the SOLO distinction CGBG alone misses, so add an LLM classifier for "relational vs multistructural".
- This is distinct from IMPROVEMENTS' "Explain it back" (which explains Dev Mate's answer); EiPE drills build *reading* skill on fresh code and give an objective pass/fail via tests, which is far more reliable than an LLM judging prose.
- Also teaches prompting skill (Denny's framing): a precise natural-language description is exactly what good prompting needs.

### Gaps
- No RCT found showing EiPE practice improves later code-writing performance; the evidence is mostly about assessment validity and deployment.
- Grading accuracy figures for CGBG not retrieved.

## 7. Non-native English speakers: first-language explanations and multilingual LLM help

### Takeaway
**Weak-to-moderate, mixed evidence.** A classic Tamil/English study found native-language instruction did not change learning outcomes for linked lists. LLM studies show learners *can* successfully solve programming tasks by prompting in Arabic, Chinese or Portuguese (with trouble naming technical terms), GPT can generate exercises in learners' native languages, and LLM grading of explanations works in 10 Indian languages (≥75% correctness for most). But in an Indian NPTEL course many students *chose English* anyway. Implication: offer the learner's language as an option and allow code-mixing (Hinglish etc.), keep technical terms in English, do not force it.

### Cited Findings
- Soosai Raj et al. (SIGCSE 2018), Tamil Nadu undergraduates learning linked lists, English-only vs English+Tamil instruction: native-language instruction did not change learning outcomes (as reported by a citing paper). — [Does Native Language Play a Role in Learning a Programming Language (academia.edu)](https://www.academia.edu/88028345/Does_Native_Language_Play_a_Role_in_Learning_a_Programming_Language)
- Jordan, Ly & Soosai Raj, *Need a Programming Exercise Generated in Your Native Language? ChatGPT's Got Your Back* (SIGCSE 2024): GPT-3.5 automatically generates non-English programming exercises. — [dblp](https://dblp1.uni-trier.de/rec/conf/sigcse/JordanLR24.html)
- Prather et al., *Breaking the Programming Language Barrier: Multilingual Prompting to Empower Non-Native English Learners* (ACE 2025): first study of non-native English speakers prompting GenAI in Arabic, Chinese and Portuguese to solve Prompt Problems; students could solve problems successfully in their native language but had difficulty specifying programming terminology and concepts. — [arXiv 2412.12800](https://arxiv.org/abs/2412.12800v1)
- *Explain in Plain Language Questions with Indic Languages* (2024): 11 CS1 code segments (5 C, 6 Python), English gold-standard prompts translated by CS faculty from Tamil Nadu, Karnataka, Maharashtra and Uttarakhand into **10 Indian languages**; CGBG with GPT-4o; correct expert translations yielded correct code at **≥75% for most languages**. In an NPTEL course deployment, many students chose English — citing familiarity with English as the technical language, difficulty writing in their mother tongue, and doubt the grader could handle their language. Faculty were allowed to keep technical terms in English or transliterate them. — [arXiv 2409.20297](https://arxiv.org/html/2409.20297v1)
- CGBG responses in Chinese worked in a CS1 deployment. — [arXiv 2403.06050](https://arxiv.org/html/2403.06050v1)
- HinglishEval (IISc, 2025) benchmarks code generation from Hindi-English code-mixed prompts. — [HinglishEval PDF](https://kiac.iisc.ac.in/wp-content/uploads/2025/06/HinglishEval.pdf)

### Inferences
- **Chat feature: "Explain in my language" toggle** (profile setting + per-reply button "Explain this in हिन्दी / தமிழ் / ...") that keeps code, keywords and technical terms in English (with a one-time gloss), matching what Indian faculty translators chose and what learners in Prather et al. struggled with.
- **Accept code-mixed input** (Hinglish/Tanglish) without "correcting" it; Gemini handles it, and HinglishEval shows it is a recognized input style.
- **Glossary chips**: when replying in another language, render English technical terms as tappable chips with a native-language definition, building the English technical vocabulary learners need (the reason many still chose English).
- Do not oversell: the only controlled learning study (Tamil) found no learning difference, so frame this as accessibility/comfort and lowering anxiety rather than "learn faster".

### Gaps
- No RCT found comparing learning outcomes when an LLM tutor explains in the learner's first language vs English.
- Sample size for the NPTEL deployment and per-language results not retrieved.
- No evidence found specific to code-switching tutoring for Indian programming students.

## 8. Motivation and affect: growth mindset, frustration detection, gamification

### Takeaway
- **Growth-mindset messaging:** a 491-student, 16-class, 7-university RCT raised *interest* in CS but did not immediately improve performance; a smaller study changed behaviors but not performance. Weak evidence for learning gains; plausible for retention/persistence.
- **Frustration detection:** detectable only coarsely from logs (repeated compiles with the same error/location, time between compiles); keystroke-only models ~0.67 accuracy; compile-error patterns correlate poorly with self-reported frustration in some studies. Text signals in chat (what Dev Mate's `[care]` uses) are a reasonable complement.
- **Gamification:** a programming-specific meta-analysis found d≈0.4 overall, driven mainly by *levels*; **badges, points, avatars and leaderboards showed no significant effect**; novelty effects fade after ~4 weeks.

### Cited Findings
- Burnette et al. (2019): scalable online 4-module growth-mindset intervention (~27 minutes total), 7 universities, 16 intro CS classes, **N=491**: treated students more interested in CS than controls (controlling for prior interest), equal gains for men and women, **no immediate effect on performance**. — [NC State news](https://news.ncsu.edu/?p=488572); [NCSU Engineering news](https://engr.ncsu.edu/news/2019/05/07/intervention-boosts-undergraduates-interest-in-computer-science/)
- A 2020 study (N=47) of an incremental-mindset intervention during programming: positive behaviors, no improvement in programming performance. — [par.nsf.gov 10148381](https://par.nsf.gov/servlets/purl/10148381)
- Interview work suggests students' own criteria for judging programming ability may explain the limited success of mindset interventions in CS. — [par.nsf.gov biblio 10144185](https://par.nsf.gov/biblio/10144185-how-do-students-talk-about-intelligence-investigation-motivation-self-efficacy-mindsets-computer-science)
- Loksa et al.'s *problem-solving* scaffolding reportedly also raised growth mindset (section 5) — i.e., teaching *how* to make progress may do more than mindset messaging alone. — [Loksa & Ko PDF](https://faculty.washington.edu/ajko/papers/Loksa2016SelfRegulation.pdf)
- Rodrigo & Baker (2009): average frustration across five labs could be estimated from consecutive compilations with the same edit location, time between compilations and error counts; lab-by-lab detection was less successful. — [Coarse-grained detection of student frustration (Ateneo)](https://archium.ateneo.edu/discs-faculty-pubs/95)
- A LearningIDE study (145 students): compile error and bug patterns did not correlate closely with frustration; different students react differently to the same situation. — [ASEE PEER paper](https://peer.asee.org/23556.pdf)
- Leong et al. (2015), contextual + keystroke logs in a Java tutor: accuracy 0.67, recall 0.833. — [SMU repository](https://ink.library.smu.edu.sg/sis_research/6909)
- Combining keystrokes, mouse clicks and interaction logs distinguishes frustration vs non-frustration at a fine grain (2016). — [SMU repository](https://ink.library.smu.edu.sg/sis_research/6972)
- D'Mello's model applied to programming: an impasse causes confusion; unresolved confusion becomes frustration; inability to resolve compile/logic errors is a key trigger. — [Atiq et al., ASEE](https://nemo.asee.org/public/conferences/374/papers/50982/download)
- Programming gamification meta-analysis (Computer Applications in Engineering Education 31(4), 2023, post-K-12 studies): overall d=0.4, attributed mainly to *levels*; badges, points, avatars and leaderboards had no significant effect. — [ISCTE repository PDF](https://repositorio.iscte-iul.pt/bitstream/10071/29213/1/article_95533.pdf)
- Broader (non-programming) meta-analyses report larger effects (g=0.822 across 41 studies), but robustness is contested: one meta-analysis found cognitive effects stable under high-rigor subsplit, another found them not robust. — [Frontiers in Psychology 2023](https://www.frontiersin.org/articles/10.3389/fpsyg.2023.1253549/full); [Sailer & Homner, Educational Psychology Review](https://link.springer.com/article/10.1007/s10648-019-09498-w)
- Longitudinal CS1 gamification: effect began decreasing after four weeks (novelty effect). — [Springer, Education and Information Technologies](https://link.springer.com/doi/10.1007/s10639-021-10770-2)

### Inferences
- **Affect detection signal for `[care]` (ADDS TO §3.4):** combine chat text with behavioral signals Dev Mate already has or will have: same error type pasted/run ≥3 times in a row, short rapid messages, time since last progress. Per Rodrigo & Baker this is good for a gentle nudge, not for high-confidence diagnosis — so the response should be an offer ("Want to try a different angle, or take 5?"), never a label ("You seem frustrated").
- **Confusion is productive until it isn't** (D'Mello): escalate help automatically only after repeated unresolved impasses — this is a principled trigger for offering the next hint-ladder rung or a Parsons puzzle.
- **Growth-mindset copy should be process-specific** ("This error trips up almost everyone learning loops; here's how to read it") rather than generic praise; standalone mindset messaging shows interest gains but not learning gains.
- **Gamification:** if anything, use *levels* (e.g., concept mastery levels from the concept tracker), not badges/points/leaderboards. This supports IMPROVEMENTS' "avoid streaks" stance with data.

### Gaps
- No study found on LLM-based frustration detection from chat text in programming tutors.
- No study found on gamification inside AI tutors specifically.

## 9. Recent (2024–2026) AI tutor studies: what features improved learning

### Takeaway
The clearest pattern: **AI help reliably boosts in-session performance, but only pedagogically structured designs preserve or improve learning.** Unstructured GPT harmed exam performance (−17%) in a ~1,000-student RCT; a guardrailed tutor mitigated the harm. A 275-student CS1 RCT found higher exercise scores and less stress but no knowledge gains. A Harvard physics RCT found large gains with a tutor built on pedagogical best practices. For AI-generated code, forcing learner reasoning before reveal (Lead-and-Reveal) and tracing (Trace-and-Predict) were the best engagement techniques. Hints that include concrete annotated examples beat abstract hints.

### Cited Findings
- Bastani et al., *Generative AI without guardrails can harm learning* (PNAS 2025, vol. 122, issue 26): ~1,000 Turkish high-school math students; practice performance +48% (GPT Base) and +127% (GPT Tutor with safeguards); on the unassisted exam GPT Base students scored **17% worse** than controls, while GPT Tutor students scored about the same as controls. Authors: students used GPT Base as a "crutch". — [SSRN](https://papers.ssrn.com/abstract=4895486); [Wharton Knowledge](https://knowledge.wharton.upenn.edu/article/without-guardrails-generative-ai-can-harm-education/); [IDEAS/PNAS record](https://ideas.repec.org/a/nas/journl/v122y2025pe2422633122.html)
- *Less stress, better scores, same learning: The dissociation of performance and learning in AI-supported programming education* (Computers & Education: AI, 2025; CS1 at TUM, **N=275**, three arms): both AI groups had substantially higher exercise scores than control, but neither produced greater pre-post knowledge gains or code-comprehension advantages. (Full text 403; details from search summary.) — [ScienceDirect](https://www.sciencedirect.com/science/article/pii/S2666920X25001778)
- Kestin, Miller et al., *AI tutoring outperforms in-class active learning* (Scientific Reports 2025, Harvard physics): median learning gains more than double those of in-class active learning; regression effect 0.63 described as an underestimate due to ceiling (quantile regression used); students learned more in less time; tutor designed using "the same pedagogical best practices as the lectures". Sample size reported as 194 (Harvard Gazette) vs N=316 pre-test group (PMC) — discrepancy unresolved. — [PMC full text](https://pmc.ncbi.nlm.nih.gov/articles/PMC12179260/); [Stanford SCALE](https://scale.stanford.edu/publications/ai-tutoring-outperforms-active-learning); [Harvard Gazette](https://news.harvard.edu/gazette/story/2024/09/professor-tailored-ai-tutor-to-physics-course-engagement-doubled/)
- Kazemitabaar et al. (CHI 2025, n=82): Lead-and-Reveal and Trace-and-Predict were the most balanced of seven engagement techniques with AI-generated code; Lead-and-Reveal improved alignment between perceived and actual ability without extra cognitive load. — [arXiv 2410.08922](https://arxiv.org/html/2410.08922v1)
- Tsinghua RCT: an AI instructional agent raised perceived learner control, which positively predicted post-test performance. — [arXiv 2505.22526](https://arxiv.org/pdf/2505.22526)
- Tutor CoPilot (K-12 math, human tutors assisted by AI): students 4 percentage points more likely to master topics. — [EdWorkingPapers](https://edworkingpapers.com/sites/default/files/ai24_1054_v2.pdf)
- Hint format: concrete code examples with in-line comments supported novices better than high-level natural-language hints (n=12). — [arXiv 2404.02213](https://arxiv.org/abs/2404.02213)
- Real-time GPT error messages reduced repeated errors by 23.5% (n=8,762). — [Stanford HAI](https://hai.stanford.edu/research/a-large-scale-rct-on-effective-error-messages-in-cs1)
- CodeTailor: personalized Parsons puzzles more engaging than LLM solutions (n=18). — [arXiv 2401.12125](https://arxiv.org/html/2401.12125v3)
- A registered post-secondary programming "Tutor AI" RCT began September 2025 (grades, confidence, motivation); no results found. — [AEA RCT registry 16639](https://www.socialscienceregistry.org/trials/16639)

### Inferences
- **Product implication: measure learning, not task success.** TUM and Bastani both show in-session scores go up even when learning does not. Dev Mate's success metrics (IMPROVEMENTS §5) should weight *unassisted* checks: e.g., a "try it without help" variant of the practice exercise a few days later, and repeat-error rate.
- **Features with the best combined evidence to add** (not in IMPROVEMENTS.md), roughly in priority order:
  1. *Lead-and-Reveal* reasoning-first walkthrough option (n=82, CHI 2025) + Loksa-style "plan first" stages (n=48, CHI 2016).
  2. *Subgoal-labeled* explanations and a *faded worked-example* sequence for practice (multi-study program).
  3. *Parsons puzzle* rung on the hint ladder, generated from the learner's own buggy code (Ericson efficiency studies; CodeTailor).
  4. *Structured error card* with an annotated mini-example + curated handwritten explanations for top errors (Wang & Mitchell n=8,762; Santos n=106; Hint Factory).
  5. *Trace-the-variables* card (Trace-and-Predict; tracing-strategy +15%).
  6. *EiPE reading drills* graded by code generation + tests (CGBG; works in Indian languages).
  7. *Explain in my language* with English technical terms preserved.
  8. Affect-aware escalation using behavioral impasse signals; levels-not-badges.
- Kestin's result suggests the pedagogical design of the tutor prompt (step-by-step, not revealing answers, aligned with course practices) is what drives gains; IMPROVEMENTS' eval set (§4.5) should include rubric items for these behaviors.

### Gaps
- Kestin et al.'s exact tutor design principles (e.g., whether pre-written solutions were included in the prompt) and time-on-task numbers were not verified (PDF/Nature page not readable this session).
- TUM study arm definitions (which AI features each arm had) not retrieved due to 403.
- No 2024–2026 programming RCT was found that isolates *which* tutor feature drives learning gains; feature-level evidence comes from lab studies (Kazemitabaar n=82, CodeTailor n=18, Hint Factory n=12).
