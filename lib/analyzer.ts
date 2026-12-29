import { BriefAnalysis, RequirementItem } from "./schema";

const VAGUE_TERMS: { term: string; risk: string; question: string }[] = [
  {
    term: "modern",
    risk: "Subjective design term with no visual reference.",
    question: "Can you share 2–3 reference websites whose style matches what you mean by 'modern'?",
  },
  {
    term: "simple",
    risk: "Unclear whether 'simple' means minimal visuals or fewer features.",
    question: "What specific pages and actions are included in a 'simple' version?",
  },
  {
    term: "quickly",
    risk: "No concrete launch date or milestone schedule.",
    question: "What exact target launch date or deadline are you aiming for?",
  },
  {
    term: "asap",
    risk: "Urgency without a fixed calendar date creates delivery disputes.",
    question: "What is the exact date you need this delivered by?",
  },
  {
    term: "fast",
    risk: "Ambiguous between delivery speed and site performance.",
    question: "Does 'fast' refer to the delivery timeline, page load speed, or both?",
  },
  {
    term: "clean",
    risk: "Subjective aesthetic preference without layout guidelines.",
    question: "Do you have brand colors, fonts, or a layout reference for the 'clean' look?",
  },
  {
    term: "affordable",
    risk: "Budget expectations are unstated.",
    question: "What is your approximate budget range for this project?",
  },
  {
    term: "user-friendly",
    risk: "No measurable UX or accessibility criteria defined.",
    question: "Who is the primary audience, and are there specific devices (mobile-first) we must prioritize?",
  },
];

function normalize(str: string): string {
  return str.toLowerCase().replace(/\s+/g, " ").trim();
}

export function verifyGrounding(
  rawInput: string,
  analysis: BriefAnalysis
): BriefAnalysis {
  const normInput = normalize(rawInput);

  const verifiedItems: RequirementItem[] = analysis.items.map((item) => {
    if (item.status === "Confirmed") {
      if (!item.source_quote || !normInput.includes(normalize(item.source_quote))) {
        return {
          ...item,
          status: "Unclear",
          source_quote: null,
          reason:
            "Downgraded by grounding verifier: no exact supporting quote found in the original request.",
        };
      }
    }
    return item;
  });

  const confirmedCount = verifiedItems.filter((i) => i.status === "Confirmed").length;
  const totalCount = Math.max(verifiedItems.length, 1);
  const readinessScore = Math.min(
    100,
    Math.round((confirmedCount / totalCount) * 100)
  );

  return {
    ...analysis,
    items: verifiedItems,
    readinessScore,
  };
}

export function analyzeDeterministically(rawInput: string): BriefAnalysis {
  const items: RequirementItem[] = [];
  const checklist: BriefAnalysis["checklist"] = [];
  const questions: BriefAnalysis["clientQuestions"] = [];
  let idCounter = 1;
  const nextId = (prefix: string) => `${prefix}-${idCounter++}`;

  const sentences = rawInput
    .split(/(?<=[.!?\n])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const deliverableRegex =
    /\b(website|landing page|web app|mobile app|e-commerce|store|portfolio|dashboard|blog|logo|redesign|booking system|contact form|login|payment|checkout|admin panel)\b/gi;
  const foundDeliverables = new Set<string>();

  for (const sentence of sentences) {
    const matches = sentence.match(deliverableRegex);
    if (matches) {
      for (const m of matches) {
        const key = m.toLowerCase();
        if (!foundDeliverables.has(key)) {
          foundDeliverables.add(key);
          items.push({
            id: nextId("req"),
            category: key.includes("form") || key.includes("login") || key.includes("payment")
              ? "Features"
              : "Deliverables",
            status: "Confirmed",
            summary: `Explicitly requested: ${m}`,
            source_quote: sentence,
            reason: "Directly stated in the client request.",
          });
          checklist.push({
            id: nextId("chk"),
            text: `Deliver ${m} (scope details to be confirmed)`,
            confirmed: true,
            checked: false,
          });
        }
      }
    }
  }

  const dateRegex =
    /\b(\d+\s*(days?|weeks?|months?)|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|monday|tuesday|wednesday|thursday|friday|next week|end of month|\d{1,2}\/\d{1,2})\b/i;
  const dateSentence = sentences.find((s) => dateRegex.test(s));
  if (dateSentence) {
    items.push({
      id: nextId("req"),
      category: "Timeline",
      status: "Confirmed",
      summary: "Timeline mentioned in request",
      source_quote: dateSentence,
      reason: "Client provided a timeframe reference.",
    });
  } else {
    items.push({
      id: nextId("req"),
      category: "Timeline",
      status: "Missing",
      summary: "No concrete deadline or launch date specified",
      source_quote: null,
      reason: "Missing delivery schedule creates priority and milestone risk.",
    });
    questions.push({
      id: nextId("q"),
      priority: "Critical Blocker",
      question: "What is your target launch date or hard deadline for this project?",
      relatedTo: "Timeline",
    });
  }

  const budgetRegex = /(\$|₹|€|£|\bbudget\b|\busd\b|\binr\b|\b\d+k\b)/i;
  const budgetSentence = sentences.find((s) => budgetRegex.test(s));
  if (budgetSentence) {
    items.push({
      id: nextId("req"),
      category: "Budget",
      status: "Confirmed",
      summary: "Budget constraint mentioned",
      source_quote: budgetSentence,
      reason: "Client referenced budget or pricing.",
    });
  } else {
    items.push({
      id: nextId("req"),
      category: "Budget",
      status: "Missing",
      summary: "No budget range provided",
      source_quote: null,
      reason: "Budget determines feasible scope and tech choices.",
    });
    questions.push({
      id: nextId("q"),
      priority: "Critical Blocker",
      question: "What budget range have you allocated for this project?",
      relatedTo: "Budget",
    });
  }

  const contentRegex = /\b(copy|text|images|photos|assets|brand guidelines|logo files|content)\b/i;
  const contentSentence = sentences.find((s) => contentRegex.test(s));
  if (contentSentence) {
    items.push({
      id: nextId("req"),
      category: "Content Ownership",
      status: "Confirmed",
      summary: "Content/assets mentioned",
      source_quote: contentSentence,
      reason: "Client referenced project content or assets.",
    });
  } else {
    items.push({
      id: nextId("req"),
      category: "Content Ownership",
      status: "Missing",
      summary: "Unclear who will supply copy, images, and brand assets",
      source_quote: null,
      reason: "Waiting on client content is the #1 cause of project delays.",
    });
    questions.push({
      id: nextId("q"),
      priority: "Critical Blocker",
      question: "Will you provide all final text, images, and brand assets, or do you need us to create them?",
      relatedTo: "Content Ownership",
    });
  }

  const lowerInput = rawInput.toLowerCase();
  for (const v of VAGUE_TERMS) {
    const regex = new RegExp(`\\b${v.term}\\b`, "i");
    if (regex.test(lowerInput)) {
      const matchingSentence =
        sentences.find((s) => regex.test(s)) || v.term;
      items.push({
        id: nextId("req"),
        category: "Constraints",
        status: "Unclear",
        summary: `Vague term flagged: "${v.term}"`,
        source_quote: matchingSentence,
        reason: v.risk,
      });
      questions.push({
        id: nextId("q"),
        priority: "Clarifying Detail",
        question: v.question,
        relatedTo: `Vague term: "${v.term}"`,
      });
    }
  }

  const doneRegex = /\b(launch|deploy|hosting|domain|handoff|approval|sign-off|maintenance)\b/i;
  const doneSentence = sentences.find((s) => doneRegex.test(s));
  if (!doneSentence) {
    items.push({
      id: nextId("req"),
      category: "Definition of Done",
      status: "Missing",
      summary: "Definition of done and handoff criteria not stated",
      source_quote: null,
      reason: "Unclear whether deployment, domain setup, or post-launch support is expected.",
    });
    questions.push({
      id: nextId("q"),
      priority: "Clarifying Detail",
      question: "What does 'done' look like—should we handle live deployment and domain setup, or just hand over the files?",
      relatedTo: "Definition of Done",
    });
  }

  const deliverableList = Array.from(foundDeliverables);
  const briefFields: BriefAnalysis["briefFields"] = [
    {
      id: "bf-deliverables",
      label: "Confirmed Deliverables",
      value:
        deliverableList.length > 0
          ? deliverableList.join(", ")
          : "To be confirmed",
      confirmed: deliverableList.length > 0,
    },
    {
      id: "bf-timeline",
      label: "Target Timeline / Deadline",
      value: dateSentence ? dateSentence : "To be confirmed",
      confirmed: Boolean(dateSentence),
    },
    {
      id: "bf-budget",
      label: "Budget Range",
      value: budgetSentence ? budgetSentence : "To be confirmed",
      confirmed: Boolean(budgetSentence),
    },
    {
      id: "bf-content",
      label: "Content & Assets Ownership",
      value: contentSentence ? contentSentence : "To be confirmed",
      confirmed: Boolean(contentSentence),
    },
    {
      id: "bf-done",
      label: "Definition of Done / Handoff",
      value: doneSentence ? doneSentence : "To be confirmed",
      confirmed: Boolean(doneSentence),
    },
  ];

  if (checklist.length === 0) {
    checklist.push({
      id: nextId("chk"),
      text: "Confirm core deliverables and page/feature list with client",
      confirmed: false,
      checked: false,
    });
  }

  const rawResult: BriefAnalysis = {
    engine: "deterministic",
    readinessScore: 0,
    items,
    briefFields,
    checklist,
    clientQuestions: questions.slice(0, 8),
  };

  return verifyGrounding(rawInput, rawResult);
}
