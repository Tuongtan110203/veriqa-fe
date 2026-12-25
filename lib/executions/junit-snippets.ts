/** What to put in a CI pipeline so its JUnit XML files reach Veriqa. Pure text, no translation: it is code. */

export const TEST_TOOLS = [
  { id: "cypress", label: "Cypress", command: "npm install -D mocha-junit-reporter\nnpx cypress run --reporter mocha-junit-reporter --reporter-options mochaFile=results/[hash].xml", files: "results/*.xml" },
  { id: "jest", label: "Jest", command: "npm install -D jest-junit\nnpx jest --reporters=default --reporters=jest-junit", files: "junit.xml" },
  { id: "vitest", label: "Vitest", command: "npx vitest run --reporter=default --reporter=junit --outputFile.junit=results.xml", files: "results.xml" },
  { id: "pytest", label: "pytest", command: "pytest --junitxml=results.xml", files: "results.xml" },
  { id: "maven", label: "JUnit / TestNG (Maven)", command: "mvn test", files: "target/surefire-reports/TEST-*.xml" },
  { id: "gradle", label: "JUnit (Gradle)", command: "./gradlew test", files: "build/test-results/test/TEST-*.xml" },
  { id: "robot", label: "Robot Framework", command: "robot --xunit results.xml tests/", files: "results.xml" },
  { id: "phpunit", label: "PHPUnit", command: "vendor/bin/phpunit --log-junit results.xml", files: "results.xml" },
  { id: "dotnet", label: ".NET", command: "dotnet add package JunitXml.TestLogger\ndotnet test --logger \"junit;LogFilePath=results.xml\"", files: "results.xml" },
  { id: "go", label: "Go", command: "go run gotest.tools/gotestsum@latest --junitfile results.xml ./...", files: "results.xml" },
  { id: "playwright", label: "Playwright", command: "PLAYWRIGHT_JUNIT_OUTPUT_NAME=results.xml npx playwright test --reporter=list,junit", files: "results.xml" },
] as const;
export type TestTool = (typeof TEST_TOOLS)[number]["id"];

export const CI_SYSTEMS = [
  { id: "github", label: "GitHub Actions" },
  { id: "gitlab", label: "GitLab CI" },
  { id: "jenkins", label: "Jenkins" },
  { id: "other", label: "curl" },
] as const;
export type CiSystem = (typeof CI_SYSTEMS)[number]["id"];

type Fields = Record<"name" | "branch" | "commitSha" | "ciProvider" | "ciUrl", string>;

function curl(url: string, files: string, token: string, fields: Partial<Fields>, indent = "") {
  const lines = [
    `curl --fail-with-body "${url}"`,
    `  -H "Authorization: Bearer ${token}"`,
    // --form-string: a branch called "@x" must not make curl read a file
    ...Object.entries(fields).map(([k, v]) => `  --form-string "${k}=${v}"`),
    // one -F per file: many tools write one file per test class
    files.includes("*") ? `  $(printf -- '-F file=@%s ' ${files})` : `  -F "file=@${files}"`,
  ];
  return lines.map((l) => indent + l).join(" \\\n");
}

export function sendSnippet(ci: CiSystem, apiUrl: string, projectId: string, files: string) {
  const url = `${apiUrl}/ingest/projects/${projectId}/junit`;
  if (ci === "github")
    return `- name: Send results to Veriqa
  if: always()   # also when tests failed
  env:
    VERIQA_API_TOKEN: \${{ secrets.VERIQA_API_TOKEN }}
    BRANCH: \${{ github.head_ref || github.ref_name }}
  run: |
${curl(url, files, "$VERIQA_API_TOKEN", {
  name: "$GITHUB_WORKFLOW #$GITHUB_RUN_NUMBER",
  branch: "$BRANCH",
  commitSha: "$GITHUB_SHA",
  ciProvider: "github_actions",
  ciUrl: "$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID",
}, "    ")}`;
  if (ci === "gitlab")
    return `after_script:   # runs also when tests failed
  - |
${curl(url, files, "$VERIQA_API_TOKEN", {
  name: "$CI_JOB_NAME #$CI_PIPELINE_IID",
  branch: "$CI_COMMIT_REF_NAME",
  commitSha: "$CI_COMMIT_SHA",
  ciProvider: "gitlab_ci",
  ciUrl: "$CI_JOB_URL",
}, "    ")}`;
  if (ci === "jenkins")
    return `post {
  always {   // also when tests failed
    withCredentials([string(credentialsId: 'veriqa-api-token', variable: 'VERIQA_API_TOKEN')]) {
      sh '''
${curl(url, files, "$VERIQA_API_TOKEN", {
  name: "$JOB_NAME #$BUILD_NUMBER",
  branch: "${GIT_BRANCH#origin/}",
  commitSha: "$GIT_COMMIT",
  ciProvider: "jenkins",
  ciUrl: "$BUILD_URL",
}, "        ")}
      '''
    }
  }
}`;
  return curl(url, files, "$VERIQA_API_TOKEN", { name: "Nightly regression", branch: "main" });
}
