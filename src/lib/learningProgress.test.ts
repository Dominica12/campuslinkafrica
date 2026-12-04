import { describe, expect, it } from 'vitest';
import { scoreObjectiveAnswers } from '../../supabase/functions/_shared/learningScoring';
import { aggregateSubjectResults, progressStats } from './learningProgress';

const questions = [
  { id: 'q1', correct_option: 'A' },
  { id: 'q2', correct_option: 'B' },
  { id: 'q3', correct_option: 'C' },
  { id: 'q4', correct_option: 'D' },
];

describe('trusted objective scoring', () => {
  it('uses server-loaded keys rather than client-submitted scores', () => {
    expect(scoreObjectiveAnswers(questions, { q1: 'A', q2: 'C', q3: 'C', q4: 'A' })).toEqual({ score: 2, total: 4, attempted: 4, incorrect: 2, percentage: 50 });
  });
  it('counts unanswered questions separately from incorrect answers', () => {
    expect(scoreObjectiveAnswers(questions, { q1: 'A', q2: 'C' })).toEqual({ score: 1, total: 4, attempted: 2, incorrect: 1, percentage: 25 });
  });
  it('rounds percentages to two decimal places', () => {
    expect(scoreObjectiveAnswers(questions.slice(0, 3), { q1: 'A' }).percentage).toBe(33.33);
  });
});

describe('My Progress calculations', () => {
  const rows = [
    { percentage: 50, completed_at: '2026-12-04T09:00:00Z' },
    { percentage: 80, completed_at: '2026-12-05T13:00:00Z' },
    { percentage: 70, completed_at: '2026-12-03T13:00:00Z' },
  ];
  it('uses only actual completed attempts for totals and averages', () => {
    expect(progressStats(rows)).toEqual({ sessions: 3, average: 66.67, highest: 80, latest: '2026-12-05T13:00:00Z' });
  });
  it('starts at zero without fabricated history', () => {
    expect(progressStats([])).toEqual({ sessions: 0, average: 0, highest: 0, latest: null });
  });
  it('combines repeated subject results across attempts', () => {
    const result = aggregateSubjectResults([
      { subject_results: [{ subject: 'English 2026', score: 5, total: 10, attempted: 10, incorrect: 5, percentage: 50 }] },
      { subject_results: [{ subject: 'English 2026', score: 10, total: 10, attempted: 10, incorrect: 0, percentage: 100 }] },
    ]);
    expect(result[0]).toMatchObject({ subject: 'English 2026', score: 15, total: 20, percentage: 75 });
  });
});
