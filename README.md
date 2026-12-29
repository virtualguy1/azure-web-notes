# Cloud Notes

Open [index.html](index.html) in a browser. The full guide works offline from that single file. No installation or account is needed. External references and cloud exercises need a connection.

## First session

1. Choose **Two-week review**. Each day groups three to five lessons around a practical question. You can start with any track.
2. Open a lesson and choose **Hide answers**. Answer each Cornell cue out loud, then select the question to reveal its notes. Compare your explanation with the summary.
3. Work through the exercise before opening the solution. Try the quiz, summarise the lesson in your own words, and mark it complete. Completion is a personal checklist.
4. Next time, choose **Review cards** and select **Review queue**. Choose **Again** to keep a cue or **Got it** to clear it. For a missed quiz, reopen the lesson and answer correctly to clear the whole-lesson reminder.
5. Press `/` to search the guide, your summaries or a class number such as `093`. Use **Corrections** to revisit assumptions from class. **Sources & labs** connects original filenames to lessons.

The browser stores progress, bookmarks and personal summaries locally. Use **My notebook → Export notes & progress** before moving the file, switching browsers or clearing storage. Restore the JSON backup from the same screen. The backup is plain text, so keep secrets out of personal notes. If the browser blocks local storage, export before closing the tab.

## Coverage and review

The guide consolidates the 98 available files from sessions 007 through 105. Session 011 and the referenced PDFs were absent. Repeated examples were grouped by topic. Administrative announcements, personal scripts and credentials were left out. The supplements address selected gaps in the [AZ-104 skills outline](https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104). Use the current outline for full exam preparation.

GPT-6.2 Sol agents drafted the three main tracks and cross-checked the material. The guide includes 36 source-specific corrections and clarifications. For technical details, each lesson links to its references. The GitHub practice section highlights [Microsoft administrator labs](https://github.com/MicrosoftLearning/AZ-104-MicrosoftAzureAdministrator), [Microsoft DevOps labs](https://github.com/MicrosoftLearning/mslearn-devops), [Azure Samples Terraform labs](https://github.com/Azure-Samples/terraform-fundamentals-labs) and [GitHub Skills](https://github.com/skills/resolve-merge-conflicts).

Browser checks in Ladybird covered all lessons, quiz choices, recall, queue filters, search, session lookup, saving and backup round trips. Layouts were checked at phone and desktop widths. The cloud examples are study fragments. No cloud infrastructure was created or live pipelines executed. Inspect permissions, costs, provider versions and cleanup instructions before using any external lab.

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

## Editing

Content lives in `content/*.json`. The filename map is in `content/sources.json`. Quiz indices start at zero. Preserve IDs when editing so existing bookmarks still resolve. Run `python3 build.py` to check coverage and rebuild the standalone page from the JSON, template, JavaScript and CSS.


## GitHub Pages

The site publishes the committed `index.html` from the root of `main`. Rebuild and commit after changing the source files. The repository owner can run `bash publish.sh` with SSH access to GitHub and GitHub CLI authenticated for Pages administration. The script uses a normal push and checks the published page against the local file. An existing alternative Pages configuration is preserved.

The browser stores personal study data on the device. Export any progress from the local guide and restore it on the hosted site to transfer it. Do not commit personal backup files.
