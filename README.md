# Cloud Notes

Open [index.html](index.html) in a browser. The full guide works offline from that single file. No installation or account is needed. External references and cloud exercises need a connection.

## First session

1. Open **Study plan** for the full six weeks. Each week has lessons, a goal and a practical checklist. Choose **Two-week refresher** to revisit the original 57 lessons in 14 sessions.
2. Open a lesson and choose **Hide answers**. Answer each Cornell cue out loud, then select it to reveal the notes. Try the exercise before opening its solution, take the quiz and write a summary from memory.
3. In **Review cards**, choose a track to begin. **Again** brings a card back in ten minutes. **Got it** schedules reviews after 1, 3, 7, 14, 30 and 60 days. Revisit **Due now** at each session. Missed questions add lessons to the **Review queue**. Answer all questions in a lesson correctly to clear its quiz reminder.
4. Open **Practical labs** to check off tasks, inspect the project files or download the ZIP. **Practice exams** has three timed papers and five two-minute interview prompts with answer checklists.
5. Press `/` to search topics, summaries or a session number such as `093`. **Corrections** revisits 36 points from class. **Sources & labs** links original filenames to lessons and lists additional exercises.

The browser stores your progress locally. Use **My notebook → Export notes & progress** before moving the file, switching browsers or clearing storage. Restore the JSON backup from the same screen. Earlier backups still work. The backup includes personal notes in plain text, so keep secrets out. If the browser blocks local storage, export before closing the tab.

## Coverage and practice

The 87 lessons include 454 Cornell cards, 181 lesson questions and 12 incident scenarios. The guide consolidates the 98 available files from sessions 007 through 105. Session 011 and the referenced PDFs were absent. Repeated examples were grouped by topic. Administrative announcements, personal scripts and credentials were left out.

The new lessons cover all five [AZ-104 skills areas](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104), Terraform state recovery and module testing, and Azure DevOps delivery from work item to rollback. Each lesson includes references. For further practice see [Microsoft administrator labs](https://github.com/MicrosoftLearning/AZ-104-MicrosoftAzureAdministrator), [Microsoft DevOps labs](https://github.com/MicrosoftLearning/mslearn-devops), [Azure Samples Terraform labs](https://github.com/Azure-Samples/terraform-fundamentals-labs) and [GitHub Skills](https://github.com/skills/resolve-merge-conflicts).

| Practice paper | Questions | Minutes |
| --- | ---: | ---: |
| AZ-104 mock | 40 | 60 |
| Cloud engineering mock | 48 | 72 |
| Incident drill | 12 | 15 |

The mocks sample the lesson bank. The incident drill uses a separate set of scenarios. These are original practice questions. Use your score breakdown to choose topics to revisit. The timer keeps running when you leave. Starting a new paper replaces the detailed results, and the last 12 scores stay in your history.

## Lab pack

- [Terraform practice](labs/terraform-practice/README.md) includes four local tests, imports, state recovery, refactoring and workspace drills. Run it in a scratch directory.
- [NextOps](labs/nextops/README.md) follows synthetic turbine readings through Application Gateway, NGINX, an internal load balancer, two APIs and private PostgreSQL. Run the four application tests locally with `python3 -m unittest discover -s labs/nextops/app`.
- [Azure Pipelines](labs/pipeline/README.md) covers validation, scans, separate plan and apply identities, protected approvals and recovery. Generate and review the provider lock file before enabling CI.

The optional Azure deployment can incur costs. Use an isolated sandbox and follow the preflight and cleanup instructions. The teaching environment uses HTTP and synthetic data even for the profile named `prod`. Browser checks covered mobile and desktop layouts, lessons, assessments, scheduling, lab files and backup compatibility. The local application and Terraform module tests passed. AzureRM provider validation, live infrastructure deployment and hosted pipeline execution remain unverified.

## Offline Terraform exercise

Use Terraform 1.5 or later. From this folder, copy the included example to a fresh scratch directory. The only resource uses Terraform’s built-in provider and local state. Leave the input as sample text.

```sh
work=$(mktemp -d) && cp labs/offline-terraform/main.tf "$work/" && cd "$work"
```

After confirming the copy succeeded and the current directory contains only the exercise, run the following commands.

```sh
terraform init
terraform validate
terraform plan -out=tfplan
terraform show tfplan
```

Expect one addition named `terraform_data.practice`. After checking the plan, apply that saved file and verify that a new plan has no changes.

```sh
terraform apply tfplan
terraform state list
terraform plan
```

Change the input to another sample string and predict the next plan. Discard the scratch folder when finished. The included exercise was tested with Terraform 1.17.3.

## Editing and hosting

The standalone website is `index.html`. It embeds the styles, JavaScript, lesson data, lab file viewer and ZIP. Keep `content/`, `labs/`, `app.js`, `style.css` and `template.html` in sync with the standalone file. GitHub Pages serves the committed HTML directly. Preserve lesson IDs and cue order so bookmarks and scheduled reviews remain valid.

The embedded lesson order is foundations, azure, azure-extra, exam, terraform, terraform-extra, devops, devops-extra and fieldwork. When updating labs, include only reviewed source files in the viewer and the ZIP. Exclude credentials, state, plans, cache directories and real input values.

For GitHub Pages, select **Deploy from a branch**, choose **main** and **/ (root)**, then save. Push changes to `index.html` on `main` to update the site.

The browser stores personal study data on the device. Export any progress from the local guide and restore it on the hosted site to transfer it. Do not commit personal backup files.
