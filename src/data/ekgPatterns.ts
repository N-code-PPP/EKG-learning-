import type { EcgPattern } from '../game/types';

export const EKG_PATTERNS: EcgPattern[] = [
  {
    id: 'anterior_stemi',
    name: 'Acute Anterior STEMI',
    shortName: 'Anterior STEMI',
    category: 'ischemia',
    categoryLabel: 'Ischemia & Infarction',
    difficulty: 'Core',
    heartRateBpm: 88,
    qrsMs: 92,
    prMs: 160,
    qtcMs: 430,
    focusLeads: ['V2', 'V3', 'III'],
    rhythmLead: 'V2',
    visualClue: {
      kind: 'st_elevation_arc',
      headline: 'Tombstone ST Arcs + Reciprocal Mirror',
      memoryHook: 'V1–V4 Tombstone Dome = Proximal LAD; look down at II/III/aVF for the reciprocal mirror.',
      targetLeads: ['V1', 'V2', 'V3', 'V4'],
      reciprocalLeads: ['II', 'III', 'aVF'],
      calloutText: 'Convex ST elevation ≥2 mm in V2–V3 with reciprocal inferior ST depression',
    },
    criteria: [
      'Convex ("tombstone") ST elevation ≥2 mm in V2–V3 (men ≥40y) or ≥1.5 mm (women) across contiguous precordial leads V1–V4',
      'Reciprocal ST-segment depression in inferior leads (II, III, aVF) confirms acute transmural injury',
      'Hyperacute broad T waves merging seamlessly with the elevated J-point',
      'Developing pathological Q waves or poor R-wave progression in V1–V3',
    ],
    pearl:
      'ST elevation in V1 > 2.5 mm or new RBBB + LAFB suggests a proximal LAD occlusion before the first septal perforator—high risk for cardiogenic shock.',
    pitfall:
      'Do not dismiss subtle early anterior ST elevation as benign early repolarization; check inferior leads for reciprocal depression, which never occurs in benign early repolarization.',
    mimicId: 'pericarditis',
    mimicContrast:
      'Anterior STEMI shows convex ("tombstone") STE localized to V1–V4 WITH reciprocal ST depression in II, III, aVF; Acute Pericarditis shows diffuse concave ("smiley") STE + PR depression with NO inferior reciprocal depression.',
    vignette: {
      patient: '58M · ED Chest Pain Bay',
      chiefComplaint: 'Crushing retrosternal chest pressure for 40 minutes, diaphoretic',
      vitals: 'BP 118/74 · HR 88 · SpO2 97% · RR 20',
      context: 'History of hypertension and 30 pack-year smoking. Pain radiates to left shoulder and is unrelieved by rest.',
    },
    diagnosisOptions: [
      {
        id: 'anterior_stemi',
        label: 'Acute Anterior STEMI (LAD Occlusion)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'pericarditis',
        label: 'Acute Pericarditis',
        isCorrect: false,
        wrongExplanation:
          'Why not Pericarditis? Look at leads II, III, and aVF—there is focal reciprocal ST depression, and the V2–V3 elevations are convex ("tombstone"), not diffuse concave saddle elevations with PR depression.',
      },
      {
        id: 'brugada_type1',
        label: 'Brugada Syndrome (Type 1)',
        isCorrect: false,
        wrongExplanation:
          'Why not Brugada? Brugada Type 1 is confined to V1–V2 with a coved downslope into an inverted T wave and never produces broad V3–V4 elevation with inferior reciprocal depression.',
      },
      {
        id: 'lbbb',
        label: 'Left Bundle Branch Block (Uncomplicated)',
        isCorrect: false,
        wrongExplanation:
          'Why not LBBB? The QRS duration is narrow (<120 ms) and lacks broad notched R waves in I, aVL, V5–V6.',
      },
    ],
    managementQuestion: {
      prompt: 'Cath lab is 12 minutes away. Which immediate action has the highest mortality benefit?',
      options: [
        {
          id: 'pci',
          label: 'Activate emergent primary PCI + loading aspirin 325 mg & P2Y12 inhibitor',
          isCorrect: true,
          rationale:
            'Immediate reperfusion (door-to-balloon <90 min) with dual antiplatelet therapy saves myocardium in acute LAD occlusion.',
        },
        {
          id: 'troponin_wait',
          label: 'Wait for high-sensitivity troponin before activating cardiology',
          isCorrect: false,
          rationale:
            'Never delay cath lab activation for troponins when STEMI criteria are met; troponin may still be normal at 40 minutes.',
        },
        {
          id: 'stress',
          label: 'Administer NSAIDs and schedule outpatient echocardiography',
          isCorrect: false,
          rationale:
            'NSAIDs increase risk of myocardial rupture and death in acute MI, and delaying reperfusion is fatal.',
        },
      ],
    },
  },
  {
    id: 'inferior_stemi',
    name: 'Acute Inferior STEMI (RCA)',
    shortName: 'Inferior STEMI',
    category: 'ischemia',
    categoryLabel: 'Ischemia & Infarction',
    difficulty: 'Core',
    heartRateBpm: 58,
    qrsMs: 90,
    prMs: 180,
    qtcMs: 420,
    focusLeads: ['III', 'II', 'aVL'],
    rhythmLead: 'III',
    visualClue: {
      kind: 'reciprocal_mirror',
      headline: 'III > II Rule + Deep aVL Reciprocal Mirror',
      memoryHook: 'ST elevation III > II + deep depression in aVL screams Right Coronary Artery (check V4R!).',
      targetLeads: ['II', 'III', 'aVF'],
      reciprocalLeads: ['I', 'aVL'],
      calloutText: 'STE in III > II with deep reciprocal ST depression in aVL → proximal RCA culprit',
    },
    criteria: [
      'ST elevation ≥1 mm in contiguous inferior leads II, III, and aVF',
      'STE in Lead III > Lead II strongly predicts RCA occlusion (rather than LCx)',
      'Reciprocal ST depression in aVL (often the earliest, most sensitive sign of inferior MI) and Lead I',
      'Sinus bradycardia or AV block frequently accompanies RCA occlusion (AV nodal artery supply)',
    ],
    pearl:
      'ST depression in aVL is present in nearly 100% of acute inferior STEMIs; if STE in III > II, immediately obtain a right-sided V4R lead to evaluate for right ventricular infarction.',
    pitfall:
      'Giving sublingual nitroglycerin to a patient with an RV-involved inferior STEMI can precipitate catastrophic, preload-dependent hypotension!',
    mimicId: 'pericarditis',
    mimicContrast:
      'Inferior STEMI has ST elevation in III > II AND deep reciprocal ST depression in aVL/I; Pericarditis has diffuse concave STE (II > III) with NO reciprocal depression in aVL.',
    vignette: {
      patient: '64F · Emergency Department',
      chiefComplaint: 'Epigastric burning, nausea, and lightheadedness for 1 hour',
      vitals: 'BP 92/58 · HR 58 · SpO2 98% · Clear lungs, elevated JVP',
      context: 'Diabetic patient initially thought she had severe reflux. Notice the clear lung fields with elevated jugular venous pressure.',
    },
    diagnosisOptions: [
      {
        id: 'inferior_stemi',
        label: 'Acute Inferior STEMI (RCA Occlusion)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'pericarditis',
        label: 'Acute Pericarditis',
        isCorrect: false,
        wrongExplanation:
          'Why not Pericarditis? Look at Lead aVL and Lead I—pronounced reciprocal ST depression rules out pericarditis immediately.',
      },
      {
        id: 'hyperkalemia',
        label: 'Severe Hyperkalemia',
        isCorrect: false,
        wrongExplanation:
          'Why not Hyperkalemia? The T waves are not narrow pinched tents globally; instead there is territorial ST elevation in II, III, aVF with reciprocal depression in aVL.',
      },
      {
        id: 'anterior_stemi',
        label: 'Acute Anterior STEMI',
        isCorrect: false,
        wrongExplanation:
          'Why not Anterior STEMI? The precordial leads V1–V4 are flat; the ST elevation is localized to the inferior territory (II, III, aVF).',
      },
    ],
    managementQuestion: {
      prompt: 'Before giving sublingual nitroglycerin for chest discomfort, what is the critical bedside step?',
      options: [
        {
          id: 'v4r',
          label: 'Obtain right-sided V4R lead and hold nitrates; give gentle IV crystalloid bolus',
          isCorrect: true,
          rationale:
            'Hypotension + clear lungs + elevated JVP in an RCA inferior STEMI is the classic triad of RV infarction—preload dependent, nitrates are contraindicated.',
        },
        {
          id: 'nitro',
          label: 'Give 3 doses of sublingual nitroglycerin and IV metoprolol',
          isCorrect: false,
          rationale:
            'Venodilation from nitrates and beta-blockade in a bradycardic RV infarct can cause cardiovascular collapse.',
        },
        {
          id: 'ppi',
          label: 'Give IV pantoprazole and observe for 6 hours',
          isCorrect: false,
          rationale:
            'Inferior STEMI frequently mimics epigastric reflux, especially in women and diabetics—emergent reperfusion is mandatory.',
        },
      ],
    },
  },
  {
    id: 'wellens_type_a',
    name: 'Wellens Syndrome (Type A)',
    shortName: 'Wellens Type A',
    category: 'ischemia',
    categoryLabel: 'Ischemia & Infarction',
    difficulty: 'Resident',
    heartRateBpm: 70,
    qrsMs: 88,
    prMs: 160,
    qtcMs: 445,
    focusLeads: ['V2', 'V3', 'V4'],
    rhythmLead: 'V2',
    visualClue: {
      kind: 'biphasic_t_flag',
      headline: 'Up-Then-Down V2–V3 Warning Flag',
      memoryHook: 'Pain-FREE patient + Biphasic (Up-then-Down) T in V2–V3 = Critical Proximal LAD ("Widowmaker").',
      targetLeads: ['V2', 'V3'],
      calloutText: 'Biphasic T waves (initial + then steep −) in V2–V3 with preserved R waves',
    },
    criteria: [
      'Deeply biphasic T waves (Type A: initial positive peak then sharp negative terminal wave) in V2–V3',
      'Occurs in a patient who is currently PAIN-FREE after recent anginal chest pain',
      'Isoelectric or minimally elevated (<1 mm) ST segment; no pathological precordial Q waves',
      'Normal or minimally elevated cardiac troponin—do not be falsely reassured',
    ],
    pearl:
      'Wellens Type A (biphasic, 25% of cases) evolves into Type B (deep symmetric T inversions, 75%). Both signal >90% proximal LAD stenosis with high risk of massive anterior MI within days.',
    pitfall:
      'NEVER send a patient with Wellens syndrome for an exercise or pharmacologic stress test—increasing demand across a critical proximal LAD lesion can trigger fatal cardiac arrest!',
    mimicId: 'brugada_type1',
    mimicContrast:
      'Wellens Type A has an isoelectric ST segment followed by a biphasic (+ then −) T wave in V2–V3 in a pain-free post-angina patient; Brugada Type 1 has high ≥2 mm coved ST elevation right off the QRS in V1–V2.',
    vignette: {
      patient: '55M · Internal Medicine Observation Unit',
      chiefComplaint: 'Severe chest tightness 3 hours ago, now completely pain-free',
      vitals: 'BP 134/82 · HR 70 · SpO2 99% · Initial troponin mildly borderline',
      context: 'Patient feels completely back to normal and asks to be discharged with an outpatient stress test.',
    },
    diagnosisOptions: [
      {
        id: 'wellens_type_a',
        label: 'Wellens Syndrome Type A (Critical Proximal LAD)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'anterior_stemi',
        label: 'Acute Anterior STEMI',
        isCorrect: false,
        wrongExplanation:
          'Why not STEMI? The J-point and ST segment are nearly isoelectric (<1 mm), not elevated into convex tombstones. This is a post-reperfusion critical stenosis signature (Wellens).',
      },
      {
        id: 'brugada_type1',
        label: 'Brugada Syndrome (Type 1)',
        isCorrect: false,
        wrongExplanation:
          'Why not Brugada? Brugada shows high coved ST elevation ≥2 mm starting right off the R wave in V1–V2, whereas Wellens has a flat ST segment leading into a biphasic T wave in V2–V3.',
      },
      {
        id: 'pericarditis',
        label: 'Acute Pericarditis (Stage III)',
        isCorrect: false,
        wrongExplanation:
          'Why not Pericarditis? Pericarditis T-wave changes are diffuse across most leads rather than sharply localized biphasic waves in V2–V3 after anginal pain.',
      },
    ],
    managementQuestion: {
      prompt: 'The patient feels great and wants to go home. What is the only safe disposition?',
      options: [
        {
          id: 'cath',
          label: 'Admit on ACS therapy (heparin/DAPT) for early invasive coronary angiography; NO stress test',
          isCorrect: true,
          rationale:
            'Wellens syndrome requires urgent coronary angiography to stent the critical proximal LAD before spontaneous re-occlusion occurs.',
        },
        {
          id: 'stress_test',
          label: 'Perform an inpatient Bruce-protocol treadmill stress test today',
          isCorrect: false,
          rationale:
            'Stress testing in Wellens syndrome is strictly contraindicated—it can precipitate acute anterior STEMI and ventricular fibrillation.',
        },
        {
          id: 'discharge',
          label: 'Discharge home since chest pain resolved and troponin is not markedly elevated',
          isCorrect: false,
          rationale:
            'Up to 75% of medically discharged Wellens patients suffer an extensive anterior MI within weeks.',
        },
      ],
    },
  },
  {
    id: 'de_winter',
    name: 'de Winter T-Wave Pattern',
    shortName: 'de Winter Pattern',
    category: 'ischemia',
    categoryLabel: 'Ischemia & Infarction',
    difficulty: 'Fellow',
    heartRateBpm: 83,
    qrsMs: 90,
    prMs: 160,
    qtcMs: 425,
    focusLeads: ['V2', 'V3', 'aVR'],
    rhythmLead: 'V3',
    visualClue: {
      kind: 'dewinter_ramp',
      headline: 'J-Point Dip → Rocket Hyperacute T',
      memoryHook: 'Upsloping ST depression launching into giant symmetric T waves in V1–V4 = STEMI Equivalent!',
      targetLeads: ['V1', 'V2', 'V3', 'V4'],
      reciprocalLeads: ['aVR'],
      calloutText: 'Upsloping J-point depression (1–3 mm) into towering symmetric T waves + subtle aVR STE',
    },
    criteria: [
      'Upsloping ST-segment depression (1–3 mm at J-point) in precordial leads V1–V6 (most prominent V2–V4)',
      'Continues directly into tall, prominent, symmetrical hyperacute T waves',
      'Subtle 0.5–1 mm ST elevation in lead aVR',
      'Absent classic precordial ST elevation—yet represents acute total proximal LAD occlusion',
    ],
    pearl:
      'Seen in ~2% of acute LAD occlusions, de Winter T waves are a true STEMI equivalent requiring immediate cath lab activation just like classic ST elevation.',
    pitfall:
      'Mistaking de Winter T waves for hyperkalemia (which has narrow pinched T waves without upsloping J-point depression) or non-emergent NSTEMI causes catastrophic reperfusion delay.',
    mimicId: 'hyperkalemia',
    mimicContrast:
      'de Winter has upsloping J-point ST depression (1–3 mm) launching into broad-shouldered symmetric T waves in V1–V4 with normal QRS/P waves; Hyperkalemia has narrow pinched tented T waves + flattened P + widened QRS.',
    vignette: {
      patient: '49M · Urgent Care Transfer',
      chiefComplaint: 'Severe substernal chest pressure with cold sweats for 50 minutes',
      vitals: 'BP 126/78 · HR 83 · SpO2 98% · Serum K+ 4.1 mEq/L on point-of-care panel',
      context: 'Computer ECG readout says "Normal sinus rhythm, nonspecific ST-T abnormality — no STEMI."',
    },
    diagnosisOptions: [
      {
        id: 'de_winter',
        label: 'de Winter T-Wave Pattern (Anterior STEMI Equivalent)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'hyperkalemia',
        label: 'Severe Hyperkalemia',
        isCorrect: false,
        wrongExplanation:
          'Why not Hyperkalemia? Point-of-care potassium is 4.1 mEq/L, the QRS is narrow, and notice the marked upsloping J-point ST depression before the tall T waves in V1–V4.',
      },
      {
        id: 'wellens_type_a',
        label: 'Wellens Syndrome Type A',
        isCorrect: false,
        wrongExplanation:
          'Why not Wellens? Wellens occurs in pain-free patients with biphasic/inverted T waves, whereas this patient has active chest pain with towering positive hyperacute T waves.',
      },
      {
        id: 'pericarditis',
        label: 'Acute Pericarditis',
        isCorrect: false,
        wrongExplanation:
          'Why not Pericarditis? The J-point is depressed in V2–V4 with subtle ST elevation in aVR—the exact opposite of acute pericarditis.',
      },
    ],
    managementQuestion: {
      prompt: 'The automated computer interpretation does not flag STEMI. What do you do?',
      options: [
        {
          id: 'activate_cath',
          label: 'Activate emergent primary PCI immediately as a STEMI equivalent',
          isCorrect: true,
          rationale:
            'de Winter syndrome has ~95–100% positive predictive value for acute proximal LAD occlusion—treat identically to anterior STEMI.',
        },
        {
          id: 'calcium',
          label: 'Give IV calcium gluconate and insulin/dextrose for peaked T waves',
          isCorrect: false,
          rationale:
            'K+ is 4.1 mEq/L; treating for hyperkalemia wastes critical door-to-balloon minutes.',
        },
        {
          id: 'serial_ecg',
          label: 'Admit to telemetry as low-risk NSTEMI for angiography in 48 hours',
          isCorrect: false,
          rationale:
            'Waiting 48 hours for an acutely occluded proximal LAD leads to massive anterior necrosis.',
        },
      ],
    },
  },
  {
    id: 'pericarditis',
    name: 'Acute Pericarditis',
    shortName: 'Acute Pericarditis',
    category: 'ischemia',
    categoryLabel: 'Ischemia & Infarction',
    difficulty: 'Core',
    heartRateBpm: 97,
    qrsMs: 86,
    prMs: 150,
    qtcMs: 410,
    focusLeads: ['II', 'V4', 'aVR'],
    rhythmLead: 'II',
    visualClue: {
      kind: 'pr_depression_smile',
      headline: 'Diffuse Smiley ST + PR Depression (Opposite in aVR)',
      memoryHook: 'Concave "Smile" STE everywhere + PR dipped down (while aVR mirrors up!) = Acute Pericarditis.',
      targetLeads: ['I', 'II', 'aVF', 'V4', 'V5'],
      reciprocalLeads: ['aVR'],
      calloutText: 'Diffuse concave ST elevation + PR depression; reciprocal PR elevation & ST depression in aVR',
    },
    criteria: [
      'Widespread concave upward ("saddle-shaped / smiley") ST elevation across multiple vascular territories',
      'PR-segment depression in limb and precordial leads (most visible in II, V4–V6)',
      'Knuckle sign in aVR: reciprocal PR-segment elevation AND ST-segment depression',
      'Absence of focal territorial reciprocal ST depression (outside aVR and V1)',
    ],
    pearl:
      'Look at the ST/T height ratio in V6: an ST elevation / T-wave amplitude ratio > 0.25 strongly favors Acute Pericarditis over Benign Early Repolarization.',
    pitfall:
      'Always rule out focal STEMI first: if ST elevation in Lead III exceeds Lead II, or if there is ST depression in aVL, it is an inferior MI until proven otherwise—never pericarditis!',
    mimicId: 'anterior_stemi',
    mimicContrast:
      'Pericarditis produces widespread concave STE + PR depression (and PR elevation/ST depression in aVR); STEMI is territorial, convex, and produces reciprocal ST depression in opposite leads.',
    vignette: {
      patient: '31M · Internal Medicine Clinic',
      chiefComplaint: 'Sharp pleuritic chest pain worse lying flat, better leaning forward',
      vitals: 'BP 124/76 · HR 97 · Temp 37.9°C · SpO2 99%',
      context: 'Had a viral upper respiratory illness 10 days ago. Auscultation reveals a faint scratchy triphasic sound at the left sternal border.',
    },
    diagnosisOptions: [
      {
        id: 'pericarditis',
        label: 'Acute Pericarditis (Stage I)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'anterior_stemi',
        label: 'Acute Anterior STEMI',
        isCorrect: false,
        wrongExplanation:
          'Why not Anterior STEMI? ST elevation is diffuse across both inferior (II, aVF) and lateral/precordial leads without reciprocal inferior depression, and there is classic PR depression with aVR PR elevation.',
      },
      {
        id: 'inferior_stemi',
        label: 'Acute Inferior STEMI',
        isCorrect: false,
        wrongExplanation:
          'Why not Inferior STEMI? Lead I and aVL show concave ST elevation (not reciprocal depression), and Lead II elevation is greater than Lead III.',
      },
      {
        id: 'wellens_type_a',
        label: 'Wellens Syndrome Type A',
        isCorrect: false,
        wrongExplanation:
          'Why not Wellens? T waves remain upright and symmetric across V2–V6 rather than deeply biphasic in V2–V3.',
      },
    ],
    managementQuestion: {
      prompt: 'For uncomplicated viral/idiopathic acute pericarditis, what is first-line pharmacotherapy?',
      options: [
        {
          id: 'nsaid_colchicine',
          label: 'High-dose NSAID (ibuprofen or aspirin) + 3 months of colchicine',
          isCorrect: true,
          rationale:
            'Colchicine added to NSAIDs halves the rate of recurrent pericarditis; reserve corticosteroids only for refractory or autoimmune cases.',
        },
        {
          id: 'steroids',
          label: 'High-dose IV methylprednisolone as first-line monotherapy',
          isCorrect: false,
          rationale:
            'First-line corticosteroids significantly increase the risk of chronic recurrent pericarditis.',
        },
        {
          id: 'heparin',
          label: 'Therapeutic IV unfractionated heparin infusion',
          isCorrect: false,
          rationale:
            'Anticoagulation in acute pericarditis carries a dangerous risk of hemorrhagic pericardial effusion and tamponade!',
        },
      ],
    },
  },
  {
    id: 'afib_rvr',
    name: 'Atrial Fibrillation with RVR',
    shortName: 'AFib with RVR',
    category: 'arrhythmia',
    categoryLabel: 'Arrhythmias',
    difficulty: 'Core',
    heartRateBpm: 128,
    qrsMs: 88,
    prMs: null,
    qtcMs: 420,
    focusLeads: ['II', 'V1'],
    rhythmLead: 'II',
    visualClue: {
      kind: 'irregular_rr_brackets',
      headline: 'No P Waves + Uneven R-R Caliper Brackets',
      memoryHook: 'Irregularly irregular R-R gaps + fibrillatory baseline squiggle (no P before any QRS) = AFib.',
      targetLeads: ['II', 'V1'],
      calloutText: 'Varying R-R intervals (360 ms to 680 ms) with absent P waves & undulating f-wave baseline',
    },
    criteria: [
      'Irregularly irregular ventricular rhythm (no repeating pattern in R-R intervals)',
      'Complete absence of organized discrete P waves prior to QRS complexes',
      'Irregularly undulating fibrillatory ("f") baseline waves (best appreciated in V1 and II)',
      'Ventricular rate >100 bpm defines Rapid Ventricular Response (RVR); narrow QRS unless aberrant',
    ],
    pearl:
      'Use your digital caliper on two consecutive R-R intervals! At very fast rates (>150 bpm), AFib can look deceptively regular to the naked eye—measuring R-R intervals exposes the irregularity immediately.',
    pitfall:
      'Never give AV nodal blockers (diltiazem, metoprolol, amiodarone, digoxin) if the AFib is WIDE and irregularly irregular—that may be pre-excited AFib (WPW), which can degenerate into VF!',
    mimicId: 'aflutter_2_1',
    mimicContrast:
      'AFib has irregularly irregular R-R intervals with chaotic fine f waves and no organized atrial pattern; Atrial Flutter 2:1 is metronomically regular at ~150 bpm with 300/min sawtooth F waves in II, III, aVF.',
    vignette: {
      patient: '72F · Internal Medicine Ward',
      chiefComplaint: 'Sudden palpitations and mild dyspnea while walking down the hall',
      vitals: 'BP 122/78 · HR 128 (irregular) · SpO2 96% · Afebrile',
      context: 'History of hypertension and prior TIA. Hemodynamically stable with no chest pain or pulmonary edema.',
    },
    diagnosisOptions: [
      {
        id: 'afib_rvr',
        label: 'Atrial Fibrillation with Rapid Ventricular Response',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'aflutter_2_1',
        label: 'Atrial Flutter with 2:1 Conduction',
        isCorrect: false,
        wrongExplanation:
          'Why not Atrial Flutter 2:1? Measure the R-R intervals—here they vary irregularly from beat to beat without a uniform sawtooth baseline at 300/min.',
      },
      {
        id: 'avnrt',
        label: 'AVNRT (Regular SVT)',
        isCorrect: false,
        wrongExplanation:
          'Why not AVNRT? AVNRT is metronomically regular (R-R variation <10 ms). Use the caliper to verify the irregular R-R intervals here.',
      },
      {
        id: 'mobitz_1',
        label: 'Mobitz Type I (Wenckebach) AV Block',
        isCorrect: false,
        wrongExplanation:
          'Why not Mobitz I? Mobitz I has clear, regularly marching sinus P waves with progressive PR prolongation, whereas this strip has no P waves at all.',
      },
    ],
    managementQuestion: {
      prompt: 'The patient is stable with symptom onset uncertain (>48h possible). What is the safest initial strategy?',
      options: [
        {
          id: 'rate_anticoag',
          label: 'Rate control (beta-blocker or diltiazem) + anticoagulate (CHA2DS2-VASc ≥2); defer cardioversion without TEE',
          isCorrect: true,
          rationale:
            'In stable AFib of unknown or >48h duration, immediate cardioversion without 3 weeks of anticoagulation or TEE risks embolic stroke.',
        },
        {
          id: 'shock_now',
          label: 'Immediate synchronized cardioversion without anticoagulation',
          isCorrect: false,
          rationale:
            'Unstable patients get immediate shock, but stable patients with >48h/unknown onset require TEE or 3 weeks of anticoagulation first.',
        },
        {
          id: 'adenosine',
          label: 'IV Adenosine 6 mg rapid push to restore sinus rhythm',
          isCorrect: false,
          rationale:
            'Adenosine only transiently slows the AV node; it does not terminate atrial fibrillation.',
        },
      ],
    },
  },
  {
    id: 'aflutter_2_1',
    name: 'Atrial Flutter (2:1 Block)',
    shortName: 'Atrial Flutter 2:1',
    category: 'arrhythmia',
    categoryLabel: 'Arrhythmias',
    difficulty: 'Core',
    heartRateBpm: 150,
    qrsMs: 88,
    prMs: null,
    qtcMs: 410,
    focusLeads: ['II', 'III', 'V1'],
    rhythmLead: 'II',
    visualClue: {
      kind: 'sawtooth_baseline',
      headline: 'Rule of 150 + Inferior Sawtooth Teeth',
      memoryHook: 'Regular narrow tachycardia right at 150 bpm? Flip the strip mentally—hunt for 300/min sawtooth waves in II, III, aVF!',
      targetLeads: ['II', 'III', 'aVF', 'V1'],
      calloutText: '300/min sawtooth flutter waves (negative in II/III/aVF, upright in V1) → 2:1 rate = 150 bpm',
    },
    criteria: [
      'Classic "sawtooth" flutter (F) waves at ~300 bpm, negative in II, III, aVF and upright/discrete in V1',
      'No flat isoelectric baseline between flutter waves in inferior leads',
      'Regular narrow-complex ventricular response at ~150 bpm (2:1 AV conduction)',
      'Always suspect 2:1 Atrial Flutter whenever a patient has a rock-steady HR near 150 bpm',
    ],
    pearl:
      'If the second flutter wave is buried inside the QRS or T wave at 150 bpm, inspect lead V1 (where flutter waves are crisp positive spikes) or use vagal maneuvers / adenosine to transiently increase AV block and unmask the sawtooth.',
    pitfall:
      'Anticoagulation rules for Atrial Flutter are IDENTICAL to Atrial Fibrillation—calculate CHA2DS2-VASc and do not overlook stroke risk!',
    mimicId: 'avnrt',
    mimicContrast:
      'Atrial Flutter 2:1 locks near ~150 bpm with continuous negative 300/min sawtooth waves in II/III/aVF and positive spikes in V1; AVNRT is typically faster (~180 bpm) with a flat baseline and a single retrograde pseudo-R′/pseudo-S notch.',
    vignette: {
      patient: '68M · Step-Down Telemetry Unit',
      chiefComplaint: 'Sudden racing heartbeat and mild fatigue post-COPD exacerbation',
      vitals: 'BP 116/72 · HR 150 (rock-steady) · SpO2 94% on 2L NC',
      context: 'Monitor alarms at exactly 150 bpm for the past 20 minutes without any heart rate variability.',
    },
    diagnosisOptions: [
      {
        id: 'aflutter_2_1',
        label: 'Atrial Flutter with 2:1 AV Conduction',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'avnrt',
        label: 'AVNRT (Paroxysmal SVT)',
        isCorrect: false,
        wrongExplanation:
          'Why not AVNRT? Look closely at II, III, and aVF—there is no flat baseline; continuous sawtooth undulations march at 300/min (exactly 2 per QRS at 150 bpm).',
      },
      {
        id: 'afib_rvr',
        label: 'Atrial Fibrillation with RVR',
        isCorrect: false,
        wrongExplanation:
          'Why not AFib? The R-R intervals are completely regular (400 ms every single beat) with organized 300/min sawtooth waves.',
      },
      {
        id: 'mono_vt',
        label: 'Monomorphic Ventricular Tachycardia',
        isCorrect: false,
        wrongExplanation:
          'Why not VT? The QRS duration is narrow (<120 ms), ruling out a ventricular origin.',
      },
    ],
    managementQuestion: {
      prompt: 'Which principle is essential when managing Atrial Flutter long-term?',
      options: [
        {
          id: 'same_anticoag',
          label: 'Apply identical CHA2DS2-VASc anticoagulation rules as AFib; cavotricuspid isthmus ablation is highly curative',
          isCorrect: true,
          rationale:
            'Typical atrial flutter carries substantial thromboembolic risk (same anticoagulation guidelines as AFib) and has >95% cure rate with catheter ablation.',
        },
        {
          id: 'no_anticoag',
          label: 'No anticoagulation needed because atrial contraction is organized',
          isCorrect: false,
          rationale:
            'At 300 bpm, effective mechanical atrial emptying fails and left atrial appendage thrombi form readily.',
        },
        {
          id: 'flecainide_alone',
          label: 'Start Class IC flecainide monotherapy without an AV nodal blocker',
          isCorrect: false,
          rationale:
            'Class IC drugs without an AV nodal blocker can slow the flutter rate to ~200 bpm and trigger dangerous 1:1 AV conduction!',
        },
      ],
    },
  },
  {
    id: 'avnrt',
    name: 'AVNRT (Narrow-Complex SVT)',
    shortName: 'AVNRT (SVT)',
    category: 'arrhythmia',
    categoryLabel: 'Arrhythmias',
    difficulty: 'Core',
    heartRateBpm: 182,
    qrsMs: 82,
    prMs: null,
    qtcMs: 395,
    focusLeads: ['V1', 'II', 'III'],
    rhythmLead: 'V1',
    visualClue: {
      kind: 'retrograde_p_notch',
      headline: 'Pseudo-R′ in V1 + Pseudo-S in II/III/aVF',
      memoryHook: 'Metronomic 180 bpm narrow strip + tiny retrograde P bump glued to the tail of QRS in V1 = AVNRT.',
      targetLeads: ['V1', 'II', 'III', 'aVF'],
      calloutText: 'Regular narrow tachycardia (182 bpm) with retrograde P creating pseudo-R′ in V1 & pseudo-S in II/III',
    },
    criteria: [
      'Abrupt-onset, metronomically regular narrow-complex tachycardia (typically 150–220 bpm)',
      'No visible sinus P wave preceding the QRS complex',
      'Retrograde P wave buried inside or right at the end of QRS: creates a pseudo-R′ in V1 and pseudo-S in II, III, aVF',
      'Compare with a prior sinus ECG: those terminal notches vanish once back in sinus rhythm',
    ],
    pearl:
      'Modified Valsalva maneuver (15 seconds strain semi-recumbent, then immediately lie flat with passive 45° leg raise) achieves >40% conversion without drugs—nearly triple standard Valsalva!',
    pitfall:
      'Always record a continuous 12-lead rhythm strip while pushing IV Adenosine: even if the tachycardia does not terminate, transient AV block reveals hidden flutter waves or atrial tachycardia.',
    mimicId: 'aflutter_2_1',
    mimicContrast:
      'AVNRT shows a crisp flat isoelectric baseline with terminal retrograde P notches (pseudo-R′ in V1); 2:1 Atrial Flutter shows continuous sawtooth waves without a flat inferior baseline, usually right at 150 bpm.',
    vignette: {
      patient: '29F · Emergency Department',
      chiefComplaint: 'Sudden pounding in neck and chest ("frog sign") while drinking iced coffee',
      vitals: 'BP 114/74 · HR 182 · SpO2 100% · Alert and anxious',
      context: 'Reports three similar abrupt-onset, abrupt-offset episodes over the past year.',
    },
    diagnosisOptions: [
      {
        id: 'avnrt',
        label: 'AV Nodal Reentrant Tachycardia (AVNRT)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'aflutter_2_1',
        label: 'Atrial Flutter with 2:1 Conduction',
        isCorrect: false,
        wrongExplanation:
          'Why not Atrial Flutter? At 182 bpm (too fast for typical 2:1 flutter of ~150 bpm), there are no continuous sawtooth waves—instead there is a discrete pseudo-R′ in V1 and pseudo-S in II/III.',
      },
      {
        id: 'afib_rvr',
        label: 'Atrial Fibrillation with RVR',
        isCorrect: false,
        wrongExplanation:
          'Why not AFib? Every single R-R interval is identically 330 ms—completely regular.',
      },
      {
        id: 'mono_vt',
        label: 'Ventricular Tachycardia',
        isCorrect: false,
        wrongExplanation:
          'Why not VT? The QRS complexes are razor-narrow (~82 ms), confirming a supraventricular circuit.',
      },
    ],
    managementQuestion: {
      prompt: 'The patient is hemodynamically stable. What is the first-line sequence to terminate this rhythm?',
      options: [
        {
          id: 'valsalva_adenosine',
          label: 'Modified Valsalva maneuver first; if unsuccessful, IV Adenosine 6 mg rapid push with saline flush',
          isCorrect: true,
          rationale:
            'Vagal maneuvers followed by rapid IV adenosine (6 mg, then 12 mg) safely break the AV nodal reentry circuit.',
        },
        {
          id: 'amiodarone',
          label: 'IV Amiodarone 150 mg over 10 minutes as first-line',
          isCorrect: false,
          rationale:
            'Amiodarone is unnecessary for stable narrow AVNRT when vagal maneuvers and adenosine act within seconds.',
        },
        {
          id: 'defib',
          label: 'Unsynchronized 200 J defibrillation immediately',
          isCorrect: false,
          rationale:
            'Unsynchronized shock risks R-on-T VF, and cardioversion is reserved for unstable patients (hypotension, ischemia, altered mental status).',
        },
      ],
    },
  },
  {
    id: 'mono_vt',
    name: 'Monomorphic Ventricular Tachycardia',
    shortName: 'Monomorphic VT',
    category: 'arrhythmia',
    categoryLabel: 'Arrhythmias',
    difficulty: 'Core',
    heartRateBpm: 167,
    qrsMs: 175,
    prMs: null,
    qtcMs: 460,
    focusLeads: ['II', 'V1', 'V2'],
    rhythmLead: 'II',
    visualClue: {
      kind: 'wide_qrs_av_dissoc',
      headline: 'Wide QRS (>160 ms) + Capture Beat & AV Dissociation',
      memoryHook: 'Wide + Fast + History of MI = VT until proven otherwise! Spot independent P bumps & narrow capture beats.',
      targetLeads: ['II', 'V1', 'V2', 'V3'],
      calloutText: 'Broad uniform QRS (~175 ms), precordial concordance, independent P waves & intermittent narrow capture beat',
    },
    criteria: [
      'Regular wide-complex tachycardia (QRS >120 ms, here ~175 ms) at 150–200 bpm',
      'AV dissociation (independent marching P waves) or fusion/capture beats are 100% specific for VT',
      'Precordial concordance (all V1–V6 QRS complexes point in the same direction)',
      'Clinical golden rule: In a patient >35y with prior MI or cardiomyopathy, >90% of wide-complex tachycardias are VT',
    ],
    pearl:
      'Notice the narrow "capture beat" on the rhythm strip where a lucky sinus impulse sneaks through the AV node to briefly depolarize the ventricles normally—this is pathognomonic for VT!',
    pitfall:
      'NEVER assume "stable vitals = SVT with aberrancy"! Patients with VT can sit upright talking with BP 115/70—giving verapamil or diltiazem to VT can cause lethal hemodynamic collapse and VF.',
    mimicId: 'lbbb',
    mimicContrast:
      'Monomorphic VT has rapid (>150 bpm) wide complexes with precordial concordance (all V1–V6 same direction), dominant initial R in aVR, AV dissociation & capture beats; LBBB has sinus P waves, deep negative S in V1, and positive M in V6.',
    vignette: {
      patient: '71M · Cardiac Telemetry Ward',
      chiefComplaint: 'Dizziness, diaphoresis, and mild chest discomfort',
      vitals: 'BP 96/62 · HR 167 · SpO2 95% · Awake and speaking',
      context: 'History of ischemic cardiomyopathy (EF 30%) after anterior MI 4 years ago.',
    },
    diagnosisOptions: [
      {
        id: 'mono_vt',
        label: 'Monomorphic Ventricular Tachycardia',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'avnrt',
        label: 'SVT (AVNRT) with Aberrancy',
        isCorrect: false,
        wrongExplanation:
          'Why not SVT with aberrancy? Look for the narrow capture beat on Lead II, positive precordial concordance across V1–V6, and prior MI history—all scream VT!',
      },
      {
        id: 'torsades',
        label: 'Torsades de Pointes',
        isCorrect: false,
        wrongExplanation:
          'Why not Torsades? Here the QRS morphology and amplitude stay uniform beat-to-beat (monomorphic) rather than twisting continuously in a sinusoidal ribbon.',
      },
      {
        id: 'lbbb',
        label: 'Sinus Tachycardia with LBBB',
        isCorrect: false,
        wrongExplanation:
          'Why not Sinus Tach + LBBB? There are no consistent sinus P waves before each QRS, and V1 is strongly positive (concordant), whereas LBBB has a deep negative S wave in V1.',
      },
    ],
    managementQuestion: {
      prompt: 'The patient has a pulse, BP 96/62, and worsening chest discomfort. What is the safest next step?',
      options: [
        {
          id: 'sync_cardioversion',
          label: 'Immediate synchronized cardioversion (100 J) with brief sedation if feasible; if fully stable, IV amiodarone or procainamide',
          isCorrect: true,
          rationale:
            'Symptomatic VT with borderline BP and chest discomfort warrants synchronized cardioversion; IV procainamide or amiodarone is used if truly stable.',
        },
        {
          id: 'diltiazem',
          label: 'IV Diltiazem 20 mg bolus to slow ventricular rate',
          isCorrect: false,
          rationale:
            'Calcium channel blockers are strictly contraindicated in VT and can precipitate cardiac arrest!',
        },
        {
          id: 'observe',
          label: 'Oral metoprolol 25 mg and recheck ECG in 1 hour',
          isCorrect: false,
          rationale:
            'Sustained VT with ischemic symptoms can degenerate into ventricular fibrillation at any second.',
        },
      ],
    },
  },
  {
    id: 'torsades',
    name: 'Torsades de Pointes',
    shortName: 'Torsades de Pointes',
    category: 'arrhythmia',
    categoryLabel: 'Arrhythmias',
    difficulty: 'Core',
    heartRateBpm: 222,
    qrsMs: 185,
    prMs: null,
    qtcMs: 560,
    focusLeads: ['II', 'V2'],
    rhythmLead: 'II',
    visualClue: {
      kind: 'torsades_envelope',
      headline: 'Twisting Ribbon Spindle Envelope',
      memoryHook: '"Twisting of the Points" — QRS peaks wax, pinch through baseline, and flip upside-down in a ribbon.',
      targetLeads: ['II', 'V2', 'V3'],
      calloutText: 'Polymorphic VT (~220 bpm) whose QRS axis twists sinusoidally around the baseline',
    },
    criteria: [
      'Polymorphic wide-complex tachycardia (typically 200–250 bpm)',
      'Characteristic undulating "twisting of the points" amplitude/polarity envelope around the isoelectric baseline',
      'Triggered by QT prolongation (acquired drugs, hypokalemia, hypomagnesemia, or congenital LQTS) + R-on-T PVC',
      'Can self-terminate (causing recurrent syncope) or degenerate rapidly into Ventricular Fibrillation',
    ],
    pearl:
      'IV Magnesium Sulfate (2 g over 1–2 min) stabilizes the myocardium and terminates Torsades EVEN WHEN serum magnesium is completely normal!',
    pitfall:
      'NEVER give IV Amiodarone for Torsades de Pointes—amiodarone further prolongs the QT interval and can worsen recurrent Torsades! Check for offending QT drugs (haloperidol, macrolides, ondansetron, methadone).',
    mimicId: 'mono_vt',
    mimicContrast:
      'Torsades is polymorphic (~220 bpm) with QRS polarity continuously waxing, pinching, and twisting around the baseline (treat with IV Mg2+); Monomorphic VT keeps a uniform beat-to-beat QRS shape.',
    vignette: {
      patient: '63F · General Medicine Floor',
      chiefComplaint: 'Witnessed syncope with brief seizure-like jerking',
      vitals: 'BP 78/44 · HR 222 · SpO2 94% · Telemetry alarm sounding',
      context: 'Admitted for community-acquired pneumonia receiving azithromycin + IV haloperidol; morning K+ was 2.9 mEq/L, baseline QTc 540 ms.',
    },
    diagnosisOptions: [
      {
        id: 'torsades',
        label: 'Torsades de Pointes (Polymorphic VT)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'mono_vt',
        label: 'Monomorphic Ventricular Tachycardia',
        isCorrect: false,
        wrongExplanation:
          'Why not Monomorphic VT? Watch the beat-to-beat axis—the QRS complexes continuously shrink, flip polarity, and expand again in a twisting spindle rather than staying uniform.',
      },
      {
        id: 'afib_rvr',
        label: 'Atrial Fibrillation with RVR',
        isCorrect: false,
        wrongExplanation:
          'Why not AFib? These are rapid wide polymorphic ventricular complexes at >220 bpm twisting around the baseline, not narrow irregular supraventricular beats.',
      },
      {
        id: 'hyperkalemia',
        label: 'Hyperkalemia Sine-Wave Pattern',
        isCorrect: false,
        wrongExplanation:
          'Why not Hyperkalemia? The patient is hypokalemic (K+ 2.9) on QT-prolonging medications, producing rapid polymorphic Torsades rather than slow sine-wave hyperkalemia.',
      },
    ],
    managementQuestion: {
      prompt: 'The rhythm briefly self-terminates with a pulse, then recurs. What is the drug of choice?',
      options: [
        {
          id: 'magnesium',
          label: 'IV Magnesium Sulfate 2 g immediately + replete K+ to >4.0 + stop QT-prolonging drugs (defibrillate if pulseless/sustained)',
          isCorrect: true,
          rationale:
            'IV Magnesium is first-line pharmacotherapy regardless of baseline Mg level; if pulseless or sustained/unstable, immediately defibrillate.',
        },
        {
          id: 'amio',
          label: 'IV Amiodarone 300 mg bolus',
          isCorrect: false,
          rationale:
            'Amiodarone prolongs the QT interval and can perpetuate pause-dependent Torsades de Pointes!',
        },
        {
          id: 'adenosine',
          label: 'IV Adenosine 6 mg push',
          isCorrect: false,
          rationale:
            'Adenosine slows heart rate/causes pauses, which worsens pause-dependent QT prolongation and Torsades.',
        },
      ],
    },
  },
  {
    id: 'mobitz_1',
    name: 'Mobitz Type I (Wenckebach) AV Block',
    shortName: 'Mobitz I (Wenckebach)',
    category: 'conduction',
    categoryLabel: 'Conduction & Blocks',
    difficulty: 'Core',
    heartRateBpm: 62,
    qrsMs: 88,
    prMs: 250,
    qtcMs: 415,
    focusLeads: ['II', 'V1'],
    rhythmLead: 'II',
    visualClue: {
      kind: 'wenckebach_ladder',
      headline: 'Longer, Longer, Longer... Drop!',
      memoryHook: 'Compare the PR before the dropped beat vs. the PR right after the pause—if it resets shorter, it is Wenckebach!',
      targetLeads: ['II', 'V1'],
      calloutText: 'Progressive PR lengthening (160 → 250 → 340 ms) → dropped QRS → resets to 160 ms (grouped beating)',
    },
    criteria: [
      'Regular atrial P-P intervals with progressive PR prolongation on consecutive beats until one P wave fails to conduct',
      'The PR interval immediately AFTER the pause is visibly shorter than the PR right BEFORE the dropped beat',
      'Classic "grouped beating" (here 4:3 clusters of 3 QRS complexes separated by pauses)',
      'Block is typically within the AV node (narrow QRS, benign/reversible prognosis)',
    ],
    pearl:
      'Forget memorizing subtle PR increments in the middle of a cluster—the fastest pro trick is comparing the PR just BEFORE the pause to the PR just AFTER the pause. If it shortens after the pause, it is Mobitz Type I.',
    pitfall:
      'Do not confuse Mobitz Type I with Mobitz Type II (constant PR before every conducted beat, infra-nodal, high risk of sudden complete heart block requiring a pacemaker!).',
    mimicId: 'complete_av_block',
    mimicContrast:
      'Mobitz I has grouped beating where PR lengthens (160→250→340 ms) then drops one QRS and resets shorter; Complete AV Block has completely regular slow R-R intervals with P waves marching independently across them.',
    vignette: {
      patient: '54M · Telemetry Unit (Overnight)',
      chiefComplaint: 'Asymptomatic; nurse calls about "dropped beats" on the monitor at 3 AM',
      vitals: 'BP 126/74 · HR 62 · SpO2 99% · Sleeping comfortably',
      context: 'Marathon runner taking metoprolol for hypertension. No syncope or dizziness.',
    },
    diagnosisOptions: [
      {
        id: 'mobitz_1',
        label: 'Second-Degree AV Block — Mobitz Type I (Wenckebach)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'complete_av_block',
        label: 'Third-Degree (Complete) AV Block',
        isCorrect: false,
        wrongExplanation:
          'Why not Complete AV Block? Here the P waves ARE conducting in a predictable 4:3 grouped pattern (progressively longer PR, then one drop), rather than marching independently of a slow regular escape rhythm.',
      },
      {
        id: 'afib_rvr',
        label: 'Atrial Fibrillation',
        isCorrect: false,
        wrongExplanation:
          'Why not AFib? Look closely at Lead II—clear, regular sinus P waves precede every QRS complex (plus one non-conducted P wave in the pause).',
      },
      {
        id: 'wpw',
        label: 'Wolff-Parkinson-White Pattern',
        isCorrect: false,
        wrongExplanation:
          'Why not WPW? The PR interval is progressively prolonging (160–340 ms), not short (<120 ms), and there is no Delta wave.',
      },
    ],
    managementQuestion: {
      prompt: 'The patient is completely asymptomatic and hemodynamically stable. What is appropriate management?',
      options: [
        {
          id: 'observe_meds',
          label: 'Reassure, observe, and review/reduce AV nodal blocking medications (beta-blocker); no pacemaker needed',
          isCorrect: true,
          rationale:
            'Asymptomatic Mobitz Type I is usually benign (high vagal tone or AV nodal drugs) and rarely progresses to complete heart block.',
        },
        {
          id: 'transvenous_pacer',
          label: 'Emergent transvenous pacemaker placement tonight',
          isCorrect: false,
          rationale:
            'Permanent/emergent pacing is indicated for Mobitz Type II or symptomatic bradycardia, not asymptomatic Wenckebach.',
        },
        {
          id: 'amiodarone',
          label: 'Start IV amiodarone infusion to suppress pauses',
          isCorrect: false,
          rationale:
            'Amiodarone further slows AV nodal conduction and will worsen AV block!',
        },
      ],
    },
  },
  {
    id: 'complete_av_block',
    name: 'Third-Degree (Complete) AV Block',
    shortName: 'Complete AV Block',
    category: 'conduction',
    categoryLabel: 'Conduction & Blocks',
    difficulty: 'Core',
    heartRateBpm: 38,
    qrsMs: 135,
    prMs: null,
    qtcMs: 450,
    focusLeads: ['II', 'V1'],
    rhythmLead: 'II',
    visualClue: {
      kind: 'complete_block_march',
      headline: 'Two Independent Drummers: P-P vs. Slow R-R',
      memoryHook: 'P waves march at ~82 bpm; QRS escapes crawl at ~38 bpm—they NEVER talk to each other (random PR intervals).',
      targetLeads: ['II', 'V1'],
      calloutText: 'Regular P-P march (730 ms) completely dissociated from regular slow escape R-R (1560 ms, 38 bpm)',
    },
    criteria: [
      'Complete AV dissociation: atrial rate (~82 bpm) exceeds ventricular escape rate (~38 bpm)',
      'Regular P-P intervals AND regular R-R intervals, but completely variable ("random") PR intervals',
      'Some P waves march right into T waves or disappear behind QRS complexes',
      'Wide escape QRS (>120 ms) implies an unstable infranodal ventricular escape focus (<40 bpm)',
    ],
    pearl:
      'Use your digital caliper to march out two consecutive P waves, then march across the strip—every single P wave lands on schedule, completely ignoring the slow ventricular QRS beats!',
    pitfall:
      'Atropine works only at the AV node—in wide-complex infranodal complete heart block, atropine is often ineffective (and rarely can paradoxically worsen block). Place transcutaneous pacing pads IMMEDIATELY!',
    mimicId: 'mobitz_1',
    mimicContrast:
      'Complete AV Block has zero relationship between P waves and slow regular escape QRS beats (~38 bpm); Mobitz I conducts in predictable clusters with progressively longer PR intervals before each dropped beat.',
    vignette: {
      patient: '79M · Emergency Department',
      chiefComplaint: 'Two episodes of near-syncope and profound fatigue today',
      vitals: 'BP 88/50 · HR 38 · SpO2 96% · Pale, cool extremities',
      context: 'History of calcific aortic sclerosis; no recent beta-blocker or digoxin use.',
    },
    diagnosisOptions: [
      {
        id: 'complete_av_block',
        label: 'Third-Degree (Complete) Heart Block',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'mobitz_1',
        label: 'Mobitz Type I (Wenckebach)',
        isCorrect: false,
        wrongExplanation:
          'Why not Mobitz I? Notice that the R-R intervals are completely regular (38 bpm) with no grouped beating, and the P waves march blindly across the QRS and T waves.',
      },
      {
        id: 'hyperkalemia',
        label: 'Hyperkalemic Sinus Arrest',
        isCorrect: false,
        wrongExplanation:
          'Why not Hyperkalemia? Distinct, regular sinus P waves are clearly marching at 82 bpm, and the T waves are not towering pinched tents.',
      },
      {
        id: 'lbbb',
        label: 'Sinus Bradycardia with LBBB',
        isCorrect: false,
        wrongExplanation:
          'Why not Sinus Bradycardia? There are more P waves than QRS complexes—the atria are beating at 82 bpm while the ventricles escape at 38 bpm.',
      },
    ],
    managementQuestion: {
      prompt: 'The patient is hypotensive (BP 88/50) and lightheaded. What is the immediate priority?',
      options: [
        {
          id: 'tcp_pacer',
          label: 'Apply transcutaneous pacing pads immediately (bridge to transvenous/permanent pacemaker) + check reversible causes (Lyme, ischemia, K+)',
          isCorrect: true,
          rationale:
            'Symptomatic wide-complex complete heart block requires immediate transcutaneous pacing readiness and urgent cardiology pacing.',
        },
        {
          id: 'repeat_atropine',
          label: 'Wait for three serial doses of atropine before placing pacing pads',
          isCorrect: false,
          rationale:
            'Infranodal wide-complex complete AV block rarely responds to atropine—never delay pacing pads in an unstable patient.',
        },
        {
          id: 'beta_blocker',
          label: 'Give IV metoprolol to match the atrial rate to the ventricular rate',
          isCorrect: false,
          rationale:
            'Beta-blockers can suppress the escape pacemaker and cause fatal asystole!',
        },
      ],
    },
  },
  {
    id: 'lbbb',
    name: 'Left Bundle Branch Block (LBBB)',
    shortName: 'Left Bundle Branch Block',
    category: 'conduction',
    categoryLabel: 'Conduction & Blocks',
    difficulty: 'Core',
    heartRateBpm: 75,
    qrsMs: 155,
    prMs: 170,
    qtcMs: 445,
    focusLeads: ['V1', 'V6', 'I'],
    rhythmLead: 'V6',
    visualClue: {
      kind: 'william_morphology',
      headline: 'WiLLiaM: "W" in V1 · "M" in V6 + Discordant ST-T',
      memoryHook: 'W in V1 + M (broad notched R) in V6 = LBBB ("WiLLiaM"). Remember: ST/T MUST point opposite the QRS!',
      targetLeads: ['V1', 'V5', 'V6', 'I', 'aVL'],
      calloutText: 'QRS ≥120 ms · Deep broad "W" in V1 · Broad notched "M" in I/aVL/V6 · Appropriate discordant ST-T',
    },
    criteria: [
      'Wide QRS duration ≥120 ms (here ~155 ms) in supraventricular rhythm',
      'Dominant deep broad S wave ("W" shape) in V1–V3',
      'Broad, notched monophasic R wave ("M" shape / bunny ears) in lateral leads I, aVL, V5, V6 with NO Q waves',
      'Appropriate discordance: ST segment and T wave deflect OPPOSITE to the terminal QRS direction',
    ],
    pearl:
      'How do you diagnose acute STEMI inside an LBBB? Use Modified Sgarbossa Criteria: (1) Concordant ST elevation ≥1 mm in ANY lead, (2) Concordant ST depression ≥1 mm in V1–V3, or (3) Excessively discordant ST elevation ≥25% of the S-wave depth!',
    pitfall:
      'Do NOT call routine discordant ST elevation in V1–V3 an anterior STEMI! In uncomplicated LBBB, modest ST elevation opposite a huge deep S wave in V1–V3 is normal—check the Sgarbossa ratio (<25% of S depth).',
    mimicId: 'wpw',
    mimicContrast:
      'LBBB has a normal PR interval (≥120 ms) with terminal ventricular delay (W in V1, M in V6); WPW widens the QRS from the FRONT via a slurred Delta ramp right after a short PR (<120 ms).',
    vignette: {
      patient: '69M · Pre-Operative Internal Medicine Consult',
      chiefComplaint: 'Routine pre-op evaluation prior to elective knee replacement; completely asymptomatic',
      vitals: 'BP 132/78 · HR 75 · SpO2 99% · Baseline exercise tolerance >4 METs',
      context: 'Prior ECG from 2 years ago is unchanged. No chest pain or dyspnea.',
    },
    diagnosisOptions: [
      {
        id: 'lbbb',
        label: 'Left Bundle Branch Block (Uncomplicated, Appropriate Discordance)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'anterior_stemi',
        label: 'Acute Anterior STEMI',
        isCorrect: false,
        wrongExplanation:
          'Why not Anterior STEMI? Notice the QRS is wide (155 ms) with a classic LBBB pattern (W in V1, M in V6). The mild V1–V3 ST elevation is <25% of the deep S wave—normal appropriate discordance!',
      },
      {
        id: 'wpw',
        label: 'Wolff-Parkinson-White Pattern',
        isCorrect: false,
        wrongExplanation:
          'Why not WPW? The PR interval is normal (170 ms), not short (<120 ms), and the widening comes from delayed left ventricular activation (not a Delta wave).',
      },
      {
        id: 'hyperkalemia',
        label: 'Severe Hyperkalemia',
        isCorrect: false,
        wrongExplanation:
          'Why not Hyperkalemia? P waves are crisp and normal, and the T waves are appropriately discordant—not narrow pinched tents.',
      },
    ],
    managementQuestion: {
      prompt: 'If this same patient later presented with crushing chest pain, which ECG sign confirms acute STEMI in LBBB?',
      options: [
        {
          id: 'sgarbossa',
          label: 'Modified Sgarbossa: Concordant STE ≥1 mm, concordant STD ≥1 mm in V1–V3, or discordant STE ≥25% of S-wave depth',
          isCorrect: true,
          rationale:
            'Modified Sgarbossa criteria achieve high specificity (~98%) and improved sensitivity for acute coronary occlusion in LBBB.',
        },
        {
          id: 'any_ste',
          label: 'Any 1 mm ST elevation in V1–V2 automatically indicates anterior STEMI',
          isCorrect: false,
          rationale:
            'Normal LBBB almost always has 1–2 mm of discordant ST elevation in V1–V3 opposite deep S waves.',
        },
        {
          id: 'impossible',
          label: 'Acute occlusion can never be detected on ECG in LBBB',
          isCorrect: false,
          rationale:
            'Modified Sgarbossa criteria allow accurate bedside identification of occlusion MI in LBBB.',
        },
      ],
    },
  },
  {
    id: 'wpw',
    name: 'Wolff-Parkinson-White (WPW) Pattern',
    shortName: 'WPW Pre-Excitation',
    category: 'conduction',
    categoryLabel: 'Conduction & Blocks',
    difficulty: 'Resident',
    heartRateBpm: 79,
    qrsMs: 135,
    prMs: 105,
    qtcMs: 420,
    focusLeads: ['II', 'V4', 'V5'],
    rhythmLead: 'V4',
    visualClue: {
      kind: 'delta_ramp',
      headline: 'Short PR (<120 ms) + Slurred Delta Ramp',
      memoryHook: 'Accessory pathway cuts the line! P wave slides straight up a slurred "Delta Triangle" ramp with no flat PR shelf.',
      targetLeads: ['II', 'V4', 'V5', 'V6'],
      calloutText: 'Short PR (105 ms) + slurred upstroke Delta wave widening the QRS to 135 ms',
    },
    criteria: [
      'Short PR interval (<120 ms, here ~105 ms) with virtually no flat PR segment',
      'Slurred initial upstroke of the QRS complex ("Delta wave") due to early ventricular pre-excitation via accessory Bundle of Kent',
      'Widened QRS complex (>110–120 ms) solely because of the early Delta onset',
      'Secondary discordant ST-T wave changes (can mimic prior MI or LVH!)',
    ],
    pearl:
      'WPW is a classic "pseudo-infarct" mimic: negative Delta waves in inferior leads or V1 can look like pathological Q waves in a completely healthy 25-year-old!',
    pitfall:
      'CRITICAL PITFALL: If a WPW patient develops Atrial Fibrillation (irregular wide-complex tachycardia), NEVER give AV nodal blockers (adenosine, diltiazem, verapamil, beta-blockers, amiodarone, digoxin)—blocking the AV node forces all impulses down the accessory pathway into Ventricular Fibrillation! Use IV Procainamide or Cardioversion.',
    mimicId: 'lbbb',
    mimicContrast:
      'WPW shows a short PR (<120 ms) where the P wave flows straight into a slurred initial Delta ramp; LBBB has a normal PR and wide notched terminal R waves ("M") in lateral leads.',
    vignette: {
      patient: '24M · Internal Medicine Sports Clearance',
      chiefComplaint: 'Occasional brief episodes of rapid palpitations during basketball',
      vitals: 'BP 118/70 · HR 79 · SpO2 100% · Normal cardiac exam',
      context: 'Otherwise healthy college athlete; resting ECG obtained due to palpitation history.',
    },
    diagnosisOptions: [
      {
        id: 'wpw',
        label: 'Wolff-Parkinson-White (WPW) Pre-Excitation',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'lbbb',
        label: 'Left Bundle Branch Block',
        isCorrect: false,
        wrongExplanation:
          'Why not LBBB? Measure the PR interval with the caliper—it is abnormally short (<120 ms) with a slurred Delta wave rising immediately off the P wave.',
      },
      {
        id: 'anterior_stemi',
        label: 'Prior Anteroseptal MI',
        isCorrect: false,
        wrongExplanation:
          'Why not Prior MI? Pre-excitation frequently creates pseudo-Q waves and discordant T waves, but the short PR (<120 ms) and positive Delta ramps in V4–V6 reveal WPW.',
      },
      {
        id: 'mobitz_1',
        label: 'First-Degree AV Block',
        isCorrect: false,
        wrongExplanation:
          'Why not First-Degree AV Block? That requires a PROLONGED PR (>200 ms), whereas here the PR is shortened (<120 ms)!',
      },
    ],
    managementQuestion: {
      prompt: 'If this patient arrives in the ED with irregular wide-complex AFib at 210 bpm, which drug is SAFE (if stable)?',
      options: [
        {
          id: 'procainamide',
          label: 'IV Procainamide (or synchronized cardioversion if any instability)',
          isCorrect: true,
          rationale:
            'Procainamide slows conduction directly across the accessory pathway without selectively funneling impulses down it; cardioversion is always safe.',
        },
        {
          id: 'diltiazem',
          label: 'IV Diltiazem or Verapamil to slow ventricular rate',
          isCorrect: false,
          rationale:
            'AV nodal blockers accelerate conduction down the accessory pathway and can trigger lethal ventricular fibrillation!',
        },
        {
          id: 'digoxin',
          label: 'IV Digoxin and Adenosine',
          isCorrect: false,
          rationale:
            'Both digoxin and adenosine shorten accessory pathway refractoriness or block the AV node—strictly contraindicated in pre-excited AFib.',
        },
      ],
    },
  },
  {
    id: 'hyperkalemia',
    name: 'Severe Hyperkalemia',
    shortName: 'Severe Hyperkalemia',
    category: 'emergency',
    categoryLabel: 'Metabolic & Structural',
    difficulty: 'Core',
    heartRateBpm: 62,
    qrsMs: 140,
    prMs: 220,
    qtcMs: 410,
    focusLeads: ['V2', 'V3', 'V4'],
    rhythmLead: 'V3',
    visualClue: {
      kind: 'peaked_t_tent',
      headline: 'Pinched Narrow "Tented" T Waves + Flattened P',
      memoryHook: 'Picture pinching the tip of the T wave straight up into a narrow sharp circus tent—wide QRS & fading P means K+ is critical!',
      targetLeads: ['V2', 'V3', 'V4', 'V5', 'II'],
      calloutText: 'Tall, narrow-based symmetrical peaked T waves + flattened P waves + widened QRS (140 ms)',
    },
    criteria: [
      'Tall, narrow-based, sharply pointed symmetrical ("tented") T waves—especially prominent in V2–V5',
      'Progressive atrial paralysis: prolonged PR (>200 ms) and flattened/disappearing P waves',
      'QRS widening (>120 ms) signaling impending deterioration into a sine-wave pattern and asystole/VF',
      'Remember the progression: Peaked T → Flattened P / Long PR → Wide QRS → Sine Wave → Arrest',
    ],
    pearl:
      'How to distinguish Hyperkalemia peaked T waves from Hyperacute Ischemic T waves? Hyperkalemia T waves are NARROW-based and sharply pinched (like a tent pole you would not want to sit on); ischemic hyperacute T waves are BROAD-based and fat!',
    pitfall:
      'Never wait for the repeat chemistry lab to confirm "hemolysis" when the ECG shows peaked T waves + widened QRS—give IV Calcium Gluconate immediately to stabilize the cardiac membrane within 1–3 minutes!',
    mimicId: 'de_winter',
    mimicContrast:
      'Hyperkalemia creates narrow-based pinched "tented" T waves globally with flattened P waves and wide QRS; de Winter shows upsloping J-point ST depression leading into broad symmetric hyperacute T waves in V1–V4.',
    vignette: {
      patient: '67M · Emergency Department',
      chiefComplaint: 'Generalized muscle weakness and nausea after missing two hemodialysis sessions',
      vitals: 'BP 148/84 · HR 62 · SpO2 98% · ESRD on MWF dialysis',
      context: 'Last dialyzed 5 days ago. Lab potassium is still pending in the analyzer.',
    },
    diagnosisOptions: [
      {
        id: 'hyperkalemia',
        label: 'Severe Hyperkalemia',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'de_winter',
        label: 'de Winter T-Wave Pattern',
        isCorrect: false,
        wrongExplanation:
          'Why not de Winter? Look at the J-point—there is no upsloping ST depression, the P waves are flattened, the QRS is widened (140 ms), and the patient missed dialysis!',
      },
      {
        id: 'anterior_stemi',
        label: 'Acute Anterior STEMI',
        isCorrect: false,
        wrongExplanation:
          'Why not Anterior STEMI? There is no convex ST elevation or inferior reciprocal depression—instead the T waves are tall, narrow pinched tents globally with flattened P waves and wide QRS.',
      },
      {
        id: 'lbbb',
        label: 'Uncomplicated LBBB',
        isCorrect: false,
        wrongExplanation:
          'Why not LBBB? Look at the towering narrow symmetrical T waves across V2–V5 and flattened P waves—this is metabolic toxicity, not isolated bundle branch block.',
      },
    ],
    managementQuestion: {
      prompt: 'While labs are pending, what is the FIRST medication you push right now?',
      options: [
        {
          id: 'calcium',
          label: 'IV Calcium Gluconate (1–2 g over 2–3 min) immediately, followed by IV Insulin + Dextrose & nebulized albuterol',
          isCorrect: true,
          rationale:
            'IV Calcium acts within 1–3 minutes to antagonize cardiac membrane excitability and prevent sudden VF/asystole while shifting therapies take effect.',
        },
        {
          id: 'kayexalate',
          label: 'Oral sodium zirconium cyclosilicate alone and recheck K+ in 4 hours',
          isCorrect: false,
          rationale:
            'GI potassium binders take hours and provide zero immediate membrane protection when QRS widening is already present!',
        },
        {
          id: 'wait_lab',
          label: 'Wait for a non-hemolyzed serum K+ before giving any IV therapy',
          isCorrect: false,
          rationale:
            'QRS widening + peaked T waves in a missed-dialysis patient is a cardiac arrest emergency—calcium is safe and lifesaving.',
        },
      ],
    },
  },
  {
    id: 'brugada_type1',
    name: 'Brugada Syndrome (Type 1)',
    shortName: 'Brugada Type 1',
    category: 'emergency',
    categoryLabel: 'Metabolic & Structural',
    difficulty: 'Fellow',
    heartRateBpm: 71,
    qrsMs: 105,
    prMs: 160,
    qtcMs: 415,
    focusLeads: ['V1', 'V2'],
    rhythmLead: 'V1',
    visualClue: {
      kind: 'brugada_coved',
      headline: 'V1–V2 Coved "Shark-Fin" Downslope → Inverted T',
      memoryHook: 'Type 1 Brugada = Coved ST ≥2 mm in V1–V2 sliding straight into a deep negative T wave (unmasked by fever!).',
      targetLeads: ['V1', 'V2'],
      calloutText: 'Coved ST elevation ≥2 mm in V1–V2 descending into symmetrical inverted T wave',
    },
    criteria: [
      'Coved ("ski-slope / shark-fin") ST-segment elevation ≥2 mm in ≥1 right precordial lead (V1 and/or V2)',
      'ST segment descends convexly directly into a deep negative T wave',
      'Only Type 1 (coved) is diagnostic of Brugada Syndrome (Type 2 saddleback requires confirmation/provocation)',
      'Often unmasked by FEVER, sodium channel blockers, alcohol, or tricyclic antidepressants',
    ],
    pearl:
      'Fever is a potent trigger for malignant ventricular arrhythmias in Brugada Syndrome (SCN5A sodium channelopathy)—treat fever aggressively with antipyretics immediately!',
    pitfall:
      'Do not dismiss nocturnal agonal breathing or "vasovagal" syncope in a young adult with a V1–V2 coved pattern—this is high-risk polymorphic VT/VF requiring electrophysiology referral for ICD evaluation.',
    mimicId: 'anterior_stemi',
    mimicContrast:
      'Brugada Type 1 is strictly isolated to V1–V2 with a coved ski-slope ST downslope into an inverted T wave and NO reciprocal depression; Anterior STEMI extends through V3–V4 with convex domes and inferior reciprocal depression.',
    vignette: {
      patient: '36M · Emergency Department',
      chiefComplaint: 'Unexplained syncope at home while febrile with influenza',
      vitals: 'BP 120/76 · HR 71 · Temp 39.2°C · SpO2 99%',
      context: 'Family history notable for an older brother who died suddenly in his sleep at age 38.',
    },
    diagnosisOptions: [
      {
        id: 'brugada_type1',
        label: 'Brugada Syndrome (Type 1 Coved Pattern)',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'anterior_stemi',
        label: 'Acute Anterior STEMI',
        isCorrect: false,
        wrongExplanation:
          'Why not Anterior STEMI? Notice the pattern is sharply isolated to V1–V2 with a coved downslope into an inverted T wave, normal V3–V6, no inferior reciprocal depression, and a classic syncope + fever + sudden death family history.',
      },
      {
        id: 'wellens_type_a',
        label: 'Wellens Syndrome Type A',
        isCorrect: false,
        wrongExplanation:
          'Why not Wellens? Wellens shows an isoelectric ST segment leading into a biphasic T wave in V2–V3, whereas here there is ≥2.5 mm coved ST takeoff right off the QRS in V1–V2.',
      },
      {
        id: 'pericarditis',
        label: 'Acute Pericarditis',
        isCorrect: false,
        wrongExplanation:
          'Why not Pericarditis? Pericarditis produces diffuse concave ST elevation with PR depression—not isolated V1–V2 coved ST elevation with T inversion.',
      },
    ],
    managementQuestion: {
      prompt: 'What is the most critical immediate bedside measure AND definitive long-term therapy for symptomatic Brugada?',
      options: [
        {
          id: 'antipyretic_icd',
          label: 'Aggressive antipyretics (acetaminophen) + telemetry now; EP consultation for ICD placement',
          isCorrect: true,
          rationale:
            'Controlling fever lowers arrhythmic storm risk immediately; symptomatic Type 1 Brugada with syncope is a Class I indication for an ICD.',
        },
        {
          id: 'flecainide',
          label: 'Start oral Flecainide to suppress ventricular ectopy',
          isCorrect: false,
          rationale:
            'Sodium channel blockers (Class IC flecainide, propafenone) WORSEN Brugada and can trigger fatal VF! (They are strictly on the BrugadaDrugs.org avoid list.)',
        },
        {
          id: 'discharge_flu',
          label: 'Discharge with oseltamivir and reassure that syncope was dehydration',
          isCorrect: false,
          rationale:
            'Syncope + Type 1 Brugada + family history of nocturnal sudden death carries high sudden cardiac death risk.',
        },
      ],
    },
  },
  {
    id: 'tca_toxicity',
    name: 'Sodium Channel Blocker / TCA Toxicity',
    shortName: 'Na+ Blocker / TCA',
    category: 'emergency',
    categoryLabel: 'Toxicology & Metabolic',
    difficulty: 'Resident',
    heartRateBpm: 122,
    qrsMs: 145,
    prMs: 165,
    qtcMs: 510,
    focusLeads: ['aVR', 'I', 'V1'],
    rhythmLead: 'II',
    visualClue: {
      kind: 'tca_avr_terminal_r',
      headline: "Wide QRS (>100 ms) + Tall Terminal R' in aVR (≥3 mm)",
      memoryHook:
        'TCA / Na+ blocker = Sinus Tachycardia + Wide QRS (>100 ms) + "R-wave rising in aVR" (≥3 mm or R/S >0.7) + deep slurred S in I/aVL.',
      targetLeads: ['aVR', 'V1'],
      reciprocalLeads: ['I', 'aVL'],
      calloutText:
        "Terminal rightward conduction delay: aVR R' ≥3 mm (R/S >0.7) + deep slurred terminal S in Lead I + wide QRS 145 ms",
    },
    criteria: [
      'QRS widening >100 ms (≥100 ms predicts seizures; ≥160 ms predicts malignant ventricular arrhythmias)',
      "Terminal right-axis deviation (120°–270°): tall terminal R' wave in aVR ≥3 mm and/or R/S ratio >0.7",
      'Deep, broad, slurred terminal S waves in lateral leads I, aVL, V5–V6 (mirroring the rightward aVR vector)',
      'Anticholinergic sinus tachycardia (>100 bpm) + QTc prolongation (>480 ms) + RBBB/Brugada-like V1 morphology',
    ],
    pearl:
      'Think beyond amitriptyline! This identical sodium-channel blockade EKG occurs with diphenhydramine, cocaine, flecainide, propafenone, bupropion, carbamazepine, and propranolol—and IV Sodium Bicarbonate (1–2 mEq/kg bolus) narrows the QRS by overcoming Na+ channel blockade via both sodium loading and serum alkalinization (target pH 7.45–7.55).',
    pitfall:
      'NEVER give Class Ia, Ic, or III antiarrhythmics (procainamide, amiodarone) for presumed VT, and NEVER give physostigmine for TCA anticholinergic delirium—antiarrhythmics worsen Na+ blockade/QT prolongation, and physostigmine precipitates refractory seizures and asystole!',
    mimicId: 'mono_vt',
    mimicContrast:
      "TCA Toxicity is an anticholinergic sinus tachycardia (visible P waves, HR ~110–130) with a hallmark terminal R' ≥3 mm in aVR and deep slurred S in Lead I treated with IV Sodium Bicarbonate; Monomorphic VT has AV dissociation/capture beats and faster rates (~150–200) treated with cardioversion or antiarrhythmics (which are lethal in TCA overdose).",
    vignette: {
      patient: '34F · Emergency Department Resuscitation Bay',
      chiefComplaint: 'Agitated confusion, dry flushed skin, and dilated pupils 2 hours after intentional ingestion',
      vitals: 'BP 88/54 · HR 122 · Temp 38.1°C · SpO2 98% · GCS 11',
      context:
        'Empty bottle of amitriptyline (prescribed for chronic migraine prophylaxis) found at bedside; serum K+ 4.0 mEq/L.',
    },
    diagnosisOptions: [
      {
        id: 'tca_toxicity',
        label: 'Sodium Channel Blocker / TCA Toxicity',
        isCorrect: true,
        wrongExplanation: '',
      },
      {
        id: 'mono_vt',
        label: 'Monomorphic Ventricular Tachycardia',
        isCorrect: false,
        wrongExplanation:
          "Why not Monomorphic VT? Look closely at the sinus P waves preceding each wide QRS, rate ~122 bpm, anticholinergic toxidrome (dilated pupils, flushed dry skin, fever), and the classic terminal R' ≥3 mm in aVR + deep S in I. Treating this as VT with amiodarone or procainamide worsens Na+ blockade!",
      },
      {
        id: 'hyperkalemia',
        label: 'Severe Hyperkalemia',
        isCorrect: false,
        wrongExplanation:
          'Why not Hyperkalemia? Although hyperkalemia widens the QRS, it slows the heart rate with flattened P waves and tall pinched tented T waves—here K+ is 4.0, rate is 122 bpm, and aVR shows a classic tall terminal R wave.',
      },
      {
        id: 'brugada_type1',
        label: 'Congenital Brugada Syndrome (Type 1)',
        isCorrect: false,
        wrongExplanation:
          'Why not Congenital Brugada? While sodium channel blockers can produce a Brugada-like V1 phenocopy, the severe global QRS widening (145 ms), terminal aVR R wave ≥3 mm, sinus tachycardia, and amitriptyline overdose point directly to acute sodium channel blocker toxicity.',
      },
    ],
    managementQuestion: {
      prompt: 'BP is 88/54 and QRS is 145 ms. What is the immediate first-line lifesaving antidote?',
      options: [
        {
          id: 'iv_bicarb',
          label: 'IV Sodium Bicarbonate 1–2 mEq/kg bolus (repeat q3–5 min until QRS narrows, target pH 7.45–7.55)',
          isCorrect: true,
          rationale:
            'High-dose IV NaHCO3 floods extracellular Na+ to competitively displace drug from myocardial sodium channels and alkalinizes serum to increase protein binding of TCAs, rapidly narrowing the QRS and improving hypotension.',
        },
        {
          id: 'amiodarone',
          label: 'IV Amiodarone 150 mg bolus over 10 minutes for wide-complex tachycardia',
          isCorrect: false,
          rationale:
            'Contraindicated! Amiodarone further prolongs QTc and impairs cardiac conduction, risking refractory Torsades de Pointes and cardiovascular collapse in TCA toxicity.',
        },
        {
          id: 'physostigmine',
          label: 'IV Physostigmine 1 mg slow push to reverse the anticholinergic delirium',
          isCorrect: false,
          rationale:
            'Classic toxicology trap! Physostigmine is strictly contraindicated in TCA overdose because it precipitates intractable seizures, severe bradycardia, and asystole.',
        },
      ],
    },
  },
];

export const PATTERN_BY_ID: Record<string, EcgPattern> = Object.fromEntries(
  EKG_PATTERNS.map((p) => [p.id, p])
);
