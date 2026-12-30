export type Detail = { title: string; content: string };

/** What a story needs of its project in projectData.json. */
export type StoryProject = {
  overview?: string;
  context: string[];
  research: string[];
  solution: string[];
  impact: string[];
  technologies: string[];
  role: string;
  duration: string;
  team: string;
  liveUrl?: string;
  images: string[];
  accordionContextData?: Detail[];
  accordionResearchData?: Detail[];
  accordionSolutionData?: Detail[];
  accordionImpactData?: Detail[];
};
