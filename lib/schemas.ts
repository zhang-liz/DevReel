import { z } from "zod";

export const productBriefSchema = z.object({
  companyName: z.string(),
  productName: z.string(),
  productSummary: z.string(),
  audience: z.string(),
  primaryUseCase: z.string(),
  proofPoints: z.array(z.string()).min(1).max(6),
  researchBrief: z.string().optional(),
  sourceUrls: z.array(z.string().url()).default([]),
});

export const brandGuideSchema = z.object({
  colors: z.object({
    primary: z.string(),
    secondary: z.string(),
    accent: z.string(),
    background: z.string(),
    text: z.string(),
  }),
  typography: z.object({
    headline: z.string(),
    body: z.string(),
    cues: z.array(z.string()).default([]),
  }),
  toneOfVoice: z.array(z.string()).min(2).max(6),
  visualStyle: z.array(z.string()).min(2).max(6),
  messagingPatterns: z.array(z.string()).min(2).max(6),
});

export const demoIdeaSchema = z.object({
  id: z.string(),
  title: z.string(),
  angle: z.string(),
  targetAudience: z.string(),
  valueProposition: z.string(),
  whyItWorks: z.string(),
  money: z.string().optional(),
  todo: z.array(z.string()).min(3).max(7).optional(),
  whatWorked: z.array(z.string()).min(1).max(4).optional(),
  whatBug: z.array(z.string()).min(1).max(4).optional(),
  whatToDo: z.array(z.string()).min(3).max(7).optional(),
  sampleApp: z.string().optional(),
  agent: z.string().optional(),
  prompt: z.string().optional(),
  dataset: z.array(z.string()).min(2).max(5).optional(),
  integration: z.string().optional(),
  expectedOutput: z.string().optional(),
  videoOutline: z.array(z.string()).min(4).max(8).optional(),
  technicalSetup: z.string().optional(),
  suggestedDemoBeats: z.array(z.string()).min(3).max(5),
  sourceUrls: z.array(z.string().url()).default([]),
});

export const scriptSchema = z.object({
  titleCard: z.string(),
  presenterScript: z.string(),
  lowerThird: z.string(),
  captions: z.array(z.string()).min(2).max(8),
  durationSeconds: z.number().min(10).max(30),
});

export const analysisSchema = z.object({
  productBrief: productBriefSchema,
  brandGuide: brandGuideSchema,
  ideas: z.array(demoIdeaSchema).length(3),
});

export const avatarJobSchema = z.object({
  id: z.string(),
  status: z.enum(["queued", "processing", "completed", "failed", "mocked"]),
  videoUrl: z.string().optional(),
  localPath: z.string().optional(),
  error: z.string().optional(),
  lastCheckedAt: z.string().optional(),
});

export const renderResultSchema = z.object({
  id: z.string(),
  status: z.enum(["completed", "failed"]),
  videoUrl: z.string().optional(),
  filePath: z.string().optional(),
  error: z.string().optional(),
});

export type ProductBrief = z.infer<typeof productBriefSchema>;
export type BrandGuide = z.infer<typeof brandGuideSchema>;
export type DemoIdea = z.infer<typeof demoIdeaSchema>;
export type IntroScript = z.infer<typeof scriptSchema>;
export type AnalysisResult = z.infer<typeof analysisSchema>;
export type AvatarJob = z.infer<typeof avatarJobSchema>;
export type RenderResult = z.infer<typeof renderResultSchema>;
