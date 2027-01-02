import type { ExperienceLevel, MatchResult, TravelPass } from '../types/hackstation';
import { shortBranch } from './authConfig';

const EXP_RANK: Record<ExperienceLevel, number> = {
  Beginner: 1,
  Intermediate: 2,
  Advanced: 3,
  Veteran: 4,
};

function normSet(arr: string[]): Set<string> {
  return new Set(arr.map((s) => s.trim().toLowerCase()).filter(Boolean));
}

/**
 * Complementary-skill builder matching algorithm.
 * Rewards teammates who BRING skills you do NOT have,
 * plus shared interests, themes, compatible hours, and experience.
 */
export function matchBuilders(
  me: TravelPass,
  candidates: TravelPass[]
): MatchResult[] {
  const mySkills = normSet([...me.skills, ...me.preferredTech]);
  const myInterests = normSet(me.interests);
  const myThemes = normSet(me.preferredThemes);
  const myRank = EXP_RANK[me.experienceLevel] ?? 2;

  return candidates
    .filter((c) => c.id !== me.id && c.lookingStatus !== 'not_looking')
    .map((pass) => {
      const theirSkillsRaw = [...new Set([...pass.skills, ...pass.preferredTech])];
      const complementarySkills = theirSkillsRaw.filter(
        (sk) => !mySkills.has(sk.trim().toLowerCase())
      );
      const identicalSkills = theirSkillsRaw.filter((sk) =>
        mySkills.has(sk.trim().toLowerCase())
      );
      const sharedInterests = pass.interests.filter((i) =>
        myInterests.has(i.trim().toLowerCase())
      );
      const sharedThemes = pass.preferredThemes.filter((t) =>
        myThemes.has(t.trim().toLowerCase())
      );

      // Weight 1: Complementary skills (max 45 pts) — rewards diversity, not clones!
      let skillScore = Math.min(45, complementarySkills.length * 14);
      if (theirSkillsRaw.length > 0 && complementarySkills.length === 0 && identicalSkills.length > 0) {
        skillScore = 8; // small baseline if identical only
      }

      // Weight 2: Shared interests & themes (max 25 pts)
      const interestScore = Math.min(15, sharedInterests.length * 5);
      const themeScore = Math.min(10, sharedThemes.length * 5);

      // Weight 3: Compatible weekly availability (max 15 pts)
      const hoursDiff = Math.abs((me.availableHours || 10) - (pass.availableHours || 10));
      const availScore = Math.max(0, 15 - Math.floor(hoursDiff / 2));

      // Weight 4: Experience compatibility (max 15 pts — adjacent or same level works well)
      const rankDiff = Math.abs(myRank - (EXP_RANK[pass.experienceLevel] ?? 2));
      const expScore = rankDiff === 0 ? 15 : rankDiff === 1 ? 12 : rankDiff === 2 ? 7 : 3;

      // Weight 5: MVGR Cross-branch diversity bonus (max 15 pts)
      const myB = (me.branch || '').trim().toLowerCase();
      const theirB = (pass.branch || '').trim().toLowerCase();
      const isCrossBranch = Boolean(myB && theirB && myB !== theirB);
      const branchScore = isCrossBranch ? 15 : 0;

      const rawTotal = skillScore + interestScore + themeScore + availScore + expScore + branchScore;
      const score = Math.max(12, Math.min(99, Math.round(rawTotal)));

      const reasons: string[] = [];
      if (isCrossBranch) {
        reasons.push(`Cross-branch: ${shortBranch(pass.branch)}`);
      }
      if (complementarySkills.length > 0) {
        reasons.push(`Brings ${complementarySkills.slice(0, 3).join(', ')}`);
      }
      if (sharedThemes.length > 0) {
        reasons.push(`Theme: ${sharedThemes.slice(0, 2).join(', ')}`);
      }
      if (sharedInterests.length > 0) {
        reasons.push(`Shared: ${sharedInterests.slice(0, 2).join(', ')}`);
      }
      if (hoursDiff <= 5) {
        reasons.push(`Similar pace (${pass.availableHours}h/wk)`);
      }
      if (reasons.length === 0) {
        reasons.push(`${pass.experienceLevel} builder`);
      }

      return {
        pass,
        score,
        complementarySkills,
        sharedInterests,
        sharedThemes,
        isCrossBranch,
        reasons,
      };
    })
    .sort((a, b) => b.score - a.score);
}
