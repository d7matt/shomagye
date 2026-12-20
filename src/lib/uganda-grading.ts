export type CurriculumLevel = "primary" | "lower_secondary_cbc" | "upper_secondary_uace";

export function gradePrimaryScore(score: number): { grade: string; points: number; remark: string } {
  if (score >= 80) return { grade: "D1", points: 1, remark: "Distinction" };
  if (score >= 70) return { grade: "D2", points: 2, remark: "Distinction" };
  if (score >= 65) return { grade: "C3", points: 3, remark: "Credit" };
  if (score >= 60) return { grade: "C4", points: 4, remark: "Credit" };
  if (score >= 55) return { grade: "C5", points: 5, remark: "Credit" };
  if (score >= 50) return { grade: "C6", points: 6, remark: "Credit" };
  if (score >= 45) return { grade: "P7", points: 7, remark: "Pass" };
  if (score >= 40) return { grade: "P8", points: 8, remark: "Pass" };
  return { grade: "F9", points: 9, remark: "Fail" };
}

export function computePrimaryDivision(bestFourPoints: number[], hasFailedEnglishOrMath: boolean): string {
  if (bestFourPoints.length < 4) return "Incomplete";
  const agg = bestFourPoints.slice(0, 4).reduce((a, b) => a + b, 0);
  if (agg >= 4 && agg <= 12 && !hasFailedEnglishOrMath) return "Division 1";
  if (agg <= 23) return "Division 2";
  if (agg <= 29) return "Division 3";
  if (agg <= 34) return "Division 4";
  return "Division U";
}

export function computeLowerSecondaryCBC(params: {
  aoi1?: number | null;
  aoi2?: number | null;
  aoi3?: number | null;
  eotScore?: number | null;
}) {
  const aois = [params.aoi1, params.aoi2, params.aoi3].filter(
    (v): v is number => typeof v === "number" && !Number.isNaN(v)
  );
  const aoiAvg = aois.length > 0 ? Number((aois.reduce((a, b) => a + b, 0) / aois.length).toFixed(2)) : 0;

  let descriptor: "Basic" | "Moderate" | "Outstanding" | "Not Assessed" = "Not Assessed";
  let identifier = 0;
  if (aoiAvg >= 2.5) {
    descriptor = "Outstanding";
    identifier = 3;
  } else if (aoiAvg >= 1.5) {
    descriptor = "Moderate";
    identifier = 2;
  } else if (aoiAvg > 0) {
    descriptor = "Basic";
    identifier = 1;
  }

  const sba20 = aoiAvg > 0 ? Number(((aoiAvg / 3) * 20).toFixed(1)) : 0;
  const eot80 = typeof params.eotScore === "number" ? Number(((params.eotScore / 100) * 80).toFixed(1)) : 0;
  const total100 = Number((sba20 + eot80).toFixed(1));

  let finalGrade = "E";
  if (total100 >= 80) finalGrade = "A";
  else if (total100 >= 70) finalGrade = "B";
  else if (total100 >= 60) finalGrade = "C";
  else if (total100 >= 50) finalGrade = "D";

  return { aoiAvg, identifier, descriptor, sba20, eot80, total100, finalGrade };
}

export function gradeUACESubject(score: number): { letter: string; points: number } {
  if (score >= 80) return { letter: "A", points: 6 };
  if (score >= 70) return { letter: "B", points: 5 };
  if (score >= 60) return { letter: "C", points: 4 };
  if (score >= 50) return { letter: "D", points: 3 };
  if (score >= 40) return { letter: "E", points: 2 };
  if (score >= 35) return { letter: "O", points: 1 };
  return { letter: "F", points: 0 };
}
