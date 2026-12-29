import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import assert from "node:assert/strict"
import { after, before, test } from "node:test"
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing"
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore"

const PROJECT_ID = "smk-rules-test"
const BOOTSTRAP_EMAIL = "shailajapullola@gmail.com"

let testEnv: RulesTestEnvironment

function makeBaseUser(uid: string, overrides: Record<string, unknown> = {}) {
  return {
    uid,
    fullName: "Test Learner",
    email: `${uid}@example.edu`,
    role: "student",
    collegeId: "",
    cohortId: "",
    inviteCode: "",
    handle: `user-${uid.toLowerCase().replace(/[^a-z0-9]/g, "")}`,
    btechYear: "3rd Year",
    rollNo: "",
    branch: "CSE",
    phone: "",
    leetcodeUsername: "",
    leetcodeVerified: false,
    leetcodeVerificationCode: `SMK-${uid.slice(0, 6).toUpperCase()}`,
    onboardingComplete: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  }
}

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(resolve(process.cwd(), "firestore.rules"), "utf8"),
      host: "127.0.0.1",
      port: 8080,
    },
  })

  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore()
    const now = Timestamp.now()

    await setDoc(doc(db, "colleges", "col-a"), {
      name: "College Alpha",
      city: "Hyderabad",
      createdBy: "boot-admin",
      createdAt: now,
    })
    await setDoc(doc(db, "colleges", "col-b"), {
      name: "College Beta",
      city: "Warangal",
      createdBy: "boot-admin",
      createdAt: now,
    })
    await setDoc(doc(db, "cohorts", "coh-a"), {
      collegeId: "col-a",
      collegeName: "College Alpha",
      name: "CSE 2026",
      targetYear: "3rd Year",
      inviteCode: "ALPHA-2026",
      active: true,
      createdBy: "boot-admin",
      createdAt: now,
    })
    await setDoc(doc(db, "cohorts", "coh-b"), {
      collegeId: "col-b",
      collegeName: "College Beta",
      name: "IT 2026",
      targetYear: "3rd Year",
      inviteCode: "BETA-2026",
      active: true,
      createdBy: "boot-admin",
      createdAt: now,
    })

    // Seed verified profiles
    await setDoc(doc(db, "users", "student-a"), {
      ...makeBaseUser("student-a", {
        collegeId: "col-a",
        cohortId: "coh-a",
        inviteCode: "ALPHA-2026",
        handle: "student-a",
      }),
      createdAt: now,
      updatedAt: now,
    })
    await setDoc(doc(db, "users", "student-b"), {
      ...makeBaseUser("student-b", {
        collegeId: "col-b",
        cohortId: "coh-b",
        inviteCode: "BETA-2026",
        handle: "student-b",
      }),
      createdAt: now,
      updatedAt: now,
    })
    await setDoc(doc(db, "users", "mentor-1"), {
      ...makeBaseUser("mentor-1", { role: "mentor", handle: "mentor-one" }),
      createdAt: now,
      updatedAt: now,
    })
    await setDoc(doc(db, "users", "tpo-a"), {
      ...makeBaseUser("tpo-a", { role: "tpo", collegeId: "col-a", handle: "tpo-alpha" }),
      createdAt: now,
      updatedAt: now,
    })
    await setDoc(doc(db, "users", "del-admin"), {
      ...makeBaseUser("del-admin", { role: "admin", handle: "del-admin" }),
      createdAt: now,
      updatedAt: now,
    })
    await setDoc(doc(db, "admins", "del-admin"), {
      grantedBy: "boot-admin",
      grantedAt: now,
    })

    // Seed session + secret + attendance + hidden test + doubt + capstone
    await setDoc(doc(db, "batch_sessions", "sess-a"), {
      collegeId: "col-a",
      cohortId: "coh-a",
      title: "Arrays Lab",
      sessionDate: "2026-12-28",
      active: true,
      createdBy: "mentor-1",
      createdAt: now,
    })
    await setDoc(doc(db, "batch_session_secrets", "sess-a"), {
      checkInCode: "XYZ999",
      updatedAt: now,
    })
    await setDoc(doc(db, "session_attendance", "sess-a_student-a"), {
      sessionId: "sess-a",
      cohortId: "coh-a",
      collegeId: "col-a",
      userId: "student-a",
      studentName: "Student A",
      status: "absent",
      recordedAt: now,
    })
    await setDoc(doc(db, "oa_problem_tests", "oap-1"), {
      testCasesJson: '[{"id":"h1","hidden":true}]',
      updatedBy: "mentor-1",
      updatedAt: now,
    })
    await setDoc(doc(db, "topic_doubts", "doubt-a"), {
      userId: "student-a",
      studentName: "Student A",
      programSlug: "dsa",
      contextId: "dsa-s1",
      contextLabel: "Arrays",
      question: "How does prefix sum handle negatives?",
      status: "open",
      mentorReply: "",
      repliedBy: "",
      createdAt: now,
      repliedAt: null,
    })
    await setDoc(doc(db, "project_submissions", "proj-verified"), {
      userId: "student-a",
      studentName: "Student A",
      studentHandle: "student-a",
      programSlug: "web-development",
      title: "Verified App",
      repoUrl: "https://github.com/example/repo",
      liveUrl: "https://example.vercel.app",
      status: "verified",
      rubricArchitecture: 9,
      rubricEdgeCases: 9,
      rubricDeployment: 9,
      mentorNotes: "Great work",
      submittedAt: now,
      reviewedAt: now,
    })
  })
})

after(async () => {
  await testEnv?.cleanup()
})

test("Dirty Dozen: default deny, self-admin escalation, role mutation, PII read, unverified admin", async () => {
  const unauth = testEnv.unauthenticatedContext().firestore()
  await assertFails(getDoc(doc(unauth, "test", "connection")))
  await assertFails(getDoc(doc(unauth, "users", "student-a")))

  const attackerDb = testEnv
    .authenticatedContext("attacker", { email: "attacker@example.edu", email_verified: true })
    .firestore()

  // 1. Self-admin escalation on create
  await assertFails(setDoc(doc(attackerDb, "users", "attacker"), makeBaseUser("attacker", { role: "admin" })))
  // 2. Role mutation on update
  const studADb = testEnv
    .authenticatedContext("student-a", { email: "student-a@example.edu", email_verified: true })
    .firestore()
  await assertFails(updateDoc(doc(studADb, "users", "student-a"), { role: "mentor", updatedAt: serverTimestamp() }))
  // 3. Cross-user PII read
  await assertFails(getDoc(doc(studADb, "users", "student-b")))
  // 11. Unverified bootstrap admin email spoof
  const spoofAdmin = testEnv
    .authenticatedContext("spoof", { email: BOOTSTRAP_EMAIL, email_verified: false })
    .firestore()
  await assertFails(getDocs(collection(spoofAdmin, "users")))
})

test("Student cannot self-tamper enrollment, handle, leetcodeVerified, transcript, or cross-college telemetry", async () => {
  const studADb = testEnv
    .authenticatedContext("student-a", { email: "student-a@example.edu", email_verified: true })
    .firestore()

  // Cannot self-switch collegeId or flip leetcodeVerified = true
  await assertFails(updateDoc(doc(studADb, "users", "student-a"), { collegeId: "col-b", updatedAt: serverTimestamp() }))
  await assertFails(updateDoc(doc(studADb, "users", "student-a"), { handle: "hacked-handle", updatedAt: serverTimestamp() }))
  await assertFails(updateDoc(doc(studADb, "users", "student-a"), { leetcodeVerified: true, updatedAt: serverTimestamp() }))

  // Cannot write public_transcripts or cohort_telemetry directly
  await assertFails(
    setDoc(doc(studADb, "public_transcripts", "student-a"), {
      userId: "student-a",
      handle: "student-a",
      displayName: "Hacker",
      btechYear: "3rd Year",
      targetTier: "Product",
      verifiedTopicsCount: 50,
      oaPassedCount: 20,
      oaBestRatio: 100,
      diagnosticOverall: 100,
      verifiedProjectsCount: 5,
      dailyActivity: { "2026-12-28": 99 },
      solvedEasy: 20,
      currentStreak: 300,
      updatedAt: serverTimestamp(),
    }),
  )
  await assertFails(
    setDoc(doc(studADb, "cohort_telemetry", "student-a"), {
      userId: "student-a",
      collegeId: "col-b",
      cohortId: "coh-b",
      displayName: "Poison",
      handle: "student-a",
      btechYear: "3rd Year",
      diagnosticScore: 100,
      verifiedTopicsCount: 50,
      oaPassedCount: 20,
      oaBestRatio: 100,
      capstoneStatus: "Verified",
      updatedAt: serverTimestamp(),
    }),
  )

  // Cannot poison College B via topic_mastery or oa_submissions collegeId
  await assertFails(
    setDoc(doc(studADb, "topic_mastery", "student-a_t1"), {
      userId: "student-a",
      collegeId: "col-b",
      programSlug: "dsa",
      topicId: "dsa-t1",
      topicTitle: "Arrays",
      status: "verified",
      verifiedAt: serverTimestamp(),
    }),
  )
  // Valid own-college topic_mastery succeeds
  await assertSucceeds(
    setDoc(doc(studADb, "topic_mastery", "student-a_t1"), {
      userId: "student-a",
      collegeId: "col-a",
      programSlug: "dsa",
      topicId: "dsa-t1",
      topicTitle: "Arrays",
      status: "verified",
      verifiedAt: serverTimestamp(),
    }),
  )
  // Cannot self-record leetcode_graphql completion
  await assertFails(
    setDoc(doc(studADb, "leetcode_completions", "student-a_lca1"), {
      userId: "student-a",
      collegeId: "col-a",
      assignmentId: "lca-1",
      slug: "two-sum",
      verifiedVia: "leetcode_graphql",
      leetcodeHandle: "fake",
      completedAt: serverTimestamp(),
    }),
  )
})

test("Check-in secrets, attendance overwrite, hidden tests, cohorts, doubts, verified capstone, enquiries", async () => {
  const studADb = testEnv
    .authenticatedContext("student-a", { email: "student-a@example.edu", email_verified: true })
    .firestore()
  const studBDb = testEnv
    .authenticatedContext("student-b", { email: "student-b@example.edu", email_verified: true })
    .firestore()
  const unauth = testEnv.unauthenticatedContext().firestore()

  // Student cannot read check-in code secret or hidden tests
  await assertFails(getDoc(doc(studADb, "batch_session_secrets", "sess-a")))
  await assertFails(getDoc(doc(studADb, "oa_problem_tests", "oap-1")))

  // Student cannot overwrite mentor-marked 'absent' attendance
  await assertFails(
    setDoc(doc(studADb, "session_attendance", "sess-a_student-a"), {
      sessionId: "sess-a",
      cohortId: "coh-a",
      collegeId: "col-a",
      userId: "student-a",
      studentName: "Student A",
      status: "present",
      recordedAt: serverTimestamp(),
    }),
  )

  // Student cannot list all colleges' active cohorts (inviteCode scraping blocked)
  await assertFails(getDocs(query(collection(studADb, "cohorts"), where("active", "==", true))))

  // Cross-student doubt read denied; owner read allowed
  await assertFails(getDoc(doc(studBDb, "topic_doubts", "doubt-a")))
  await assertSucceeds(getDoc(doc(studADb, "topic_doubts", "doubt-a")))

  // Terminal state locking on verified capstone
  await assertFails(
    updateDoc(doc(studADb, "project_submissions", "proj-verified"), {
      title: "Tampered Title",
      status: "pending",
    }),
  )

  // Direct unauthenticated campus_enquiries create blocked (must use /api/enquiry)
  await assertFails(
    setDoc(doc(unauth, "campus_enquiries", "enq-spam"), {
      name: "Bot",
      email: "bot@spam.example",
      interest: "Spam",
      batchYear: "3rd Year",
      note: "Buy now",
      createdAt: serverTimestamp(),
    }),
  )
})

test("Delegated admin & mentor can list colleges/cohorts; mentor attribution enforced", async () => {
  const mentorDb = testEnv
    .authenticatedContext("mentor-1", { email: "mentor-1@example.edu", email_verified: true })
    .firestore()
  const delAdminDb = testEnv
    .authenticatedContext("del-admin", { email: "del-admin@example.edu", email_verified: true })
    .firestore()
  const tpoADb = testEnv
    .authenticatedContext("tpo-a", { email: "tpo-a@example.edu", email_verified: true })
    .firestore()

  // H5 fix: delegated admin and mentor can list colleges & cohorts cleanly
  const mColleges = await assertSucceeds(getDocs(collection(mentorDb, "colleges")))
  assert.equal(mColleges.size, 2)
  const aCohorts = await assertSucceeds(getDocs(collection(delAdminDb, "cohorts")))
  assert.equal(aCohorts.size, 2)

  // Mentor can read check-in secrets & hidden tests
  await assertSucceeds(getDoc(doc(mentorDb, "batch_session_secrets", "sess-a")))
  await assertSucceeds(getDoc(doc(mentorDb, "oa_problem_tests", "oap-1")))

  // TPO scoped strictly to col-a
  await assertSucceeds(
    getDocs(query(collection(tpoADb, "cohort_telemetry"), where("collegeId", "==", "col-a"))),
  )
  await assertFails(
    getDocs(query(collection(tpoADb, "cohort_telemetry"), where("collegeId", "==", "col-b"))),
  )

  // M1 fix: mentor cannot forge issuedBy on certificate
  await assertFails(
    setDoc(doc(mentorDb, "certificates", "cert-forged"), {
      userId: "student-a",
      studentName: "Student A",
      studentHandle: "student-a",
      programSlug: "dsa",
      programTitle: "DSA Track",
      cohortName: "CSE 2026",
      issuedBy: "someone-else",
      issuedAt: serverTimestamp(),
    }),
  )
  await assertSucceeds(
    setDoc(doc(mentorDb, "certificates", "cert-valid"), {
      userId: "student-a",
      studentName: "Student A",
      studentHandle: "student-a",
      programSlug: "dsa",
      programTitle: "DSA Track",
      cohortName: "CSE 2026",
      issuedBy: "mentor-1",
      issuedAt: serverTimestamp(),
    }),
  )

  // Non-bootstrap admin cannot delete admins collection doc
  await assertFails(deleteDoc(doc(delAdminDb, "admins", "del-admin")))
})

test("Unverified email accounts blocked from student writes", async () => {
  const unverifiedDb = testEnv
    .authenticatedContext("unver-1", { email: "unver@example.edu", email_verified: false })
    .firestore()
  await assertFails(
    setDoc(doc(unverifiedDb, "diagnostic_attempts", "diag-unver"), {
      userId: "unver-1",
      btechYear: "3rd Year",
      targetTier: "Product",
      overallScore: 60,
      problemSolving: 60,
      complexityIntuition: 60,
      implementationSpeed: 60,
      stackReadiness: 60,
      recommendedSlug: "dsa",
      recommendedStageId: "dsa-s1",
      createdAt: serverTimestamp(),
    }),
  )

  // Even verified students cannot forge diagnostic_attempts directly (Admin-SDK-only writes)
  const studADb = testEnv
    .authenticatedContext("student-a", { email: "student-a@example.edu", email_verified: true })
    .firestore()
  await assertFails(
    setDoc(doc(studADb, "diagnostic_attempts", "diag-forged"), {
      userId: "student-a",
      btechYear: "3rd Year",
      targetTier: "Product Startup / Engineering",
      overallScore: 98,
      problemSolving: 98,
      complexityIntuition: 98,
      implementationSpeed: 98,
      stackReadiness: 98,
      recommendedSlug: "dsa",
      recommendedStageId: "dsa-s5",
      createdAt: serverTimestamp(),
    }),
  )
})
