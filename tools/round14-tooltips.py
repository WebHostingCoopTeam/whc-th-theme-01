#!/usr/bin/env python3
"""Round 14: replace placeholder tooltip text in tip-bubble spans.

Line-based: each (file, line) must contain one of the known placeholder
strings; only that substring is replaced, markup untouched.
"""
import sys

PLACEHOLDERS = [
    "Tooltip placeholder \u2014 more information about this section will be added here.",
    "More information about this section is coming soon.",
    "Placeholder tooltip text.",
    "More information about account security is coming soon.",
    "More information about account deactivation is coming soon.",
    "More information about profile information is coming soon.",
    "More information about member information is coming soon.",
    "More information about member experience is coming soon.",
    "More information about personal information is coming soon.",
    "More information about two-factor authentication is coming soon.",
    "More information about configuring two-factor authentication is coming soon.",
    "More information about trusted devices is coming soon.",
    "More information about login history is coming soon.",
    "More information about changing your password is coming soon.",
    "More information about active sessions is coming soon.",
    "More information about account recovery is coming soon.",
    "More information about deleting your personal information is coming soon.",
    "More information about permanently deleting your account is coming soon.",
    "More information about updating your profile picture is coming soon.",
]

# Shared texts (same section, same wording on every page that has it)
TOWNHALL_VOTING = ("Browse petitions submitted by members and vote Yes or No on the ideas "
    "that matter to you. Use the search box to find a petition by title, and open any "
    "petition to read the full proposal.")
RELATED_POSTS = ("More posts from the WebHosting.coop blog. Select a title to read the full article.")
SUBMIT_PETITION = ("Have an idea for the cooperative? Submit a petition proposing creative ideas "
    "and innovative solutions \u2014 members vote on it, and approved petitions go to the board.")
BLOG_POSTS_SIDEBAR = ("The latest posts from the WebHosting.coop blog. Select a title to read the "
    "full article, or choose View All Blog Posts to see them all.")
UPCOMING_MEETINGS = ("Board and member meetings coming up. Select a meeting to see its date, time, and agenda.")
COMMENTS = ("Share your thoughts and join the discussion. You can vote comments up or down, "
    "and reply to other members.")
PETITION_AUTHOR = ("The member who submitted this petition. Select Visit Profile to see their member profile.")
ABOUT_BRIAN = "A short introduction to this member \u2014 their background and what they do."
ABOUT_BRIAN_SIDEBAR = ("Watch a short video introduction from this member, and find a link to their portfolio.")
OCCUPATION = "This member's current role at WebHosting.coop."
EXPERIENCE_CARD = "The skills and subjects this member has experience in."
VOTING_HISTORY = ("Every petition this member has voted on, with the vote they cast. "
    "Use the search box to find a vote by title.")
PROF_SUMMARY = "A summary of this member's professional background and experience."
EMPLOYMENT = "Where this member has worked, and the roles they held."
EDUCATION = "This member's education \u2014 schools attended and qualifications."
ACHIEVEMENTS = "Notable projects and accomplishments from this member's career."

# (file, 1-based line) -> new tooltip text
EDITS = {
    # --- index.html / index-linked.html / townhall.html (shared sections) ---
    ("index.html", 266): TOWNHALL_VOTING,
    ("index.html", 421): RELATED_POSTS,
    ("index.html", 460): SUBMIT_PETITION,
    ("index.html", 472): BLOG_POSTS_SIDEBAR,
    ("index.html", 493): UPCOMING_MEETINGS,
    ("index-linked.html", 267): TOWNHALL_VOTING,
    ("index-linked.html", 422): RELATED_POSTS,
    ("index-linked.html", 461): SUBMIT_PETITION,
    ("index-linked.html", 473): BLOG_POSTS_SIDEBAR,
    ("index-linked.html", 494): UPCOMING_MEETINGS,
    ("townhall.html", 126): TOWNHALL_VOTING,
    ("townhall.html", 298): SUBMIT_PETITION,
    ("townhall.html", 310): BLOG_POSTS_SIDEBAR,
    ("townhall.html", 331): UPCOMING_MEETINGS,
    # --- blog.html ---
    ("blog.html", 314): ("News, guides, and updates from WebHosting.coop. "
        "Use the search box to find a post by title."),
    ("blog.html", 420): RELATED_POSTS,
    ("blog.html", 459): SUBMIT_PETITION,
    ("blog.html", 472): BLOG_POSTS_SIDEBAR,
    ("blog.html", 505): UPCOMING_MEETINGS,
    # --- blog-post.html ---
    ("blog-post.html", 171): COMMENTS,
    ("blog-post.html", 472): RELATED_POSTS,
    ("blog-post.html", 511): SUBMIT_PETITION,
    ("blog-post.html", 524): BLOG_POSTS_SIDEBAR,
    ("blog-post.html", 557): UPCOMING_MEETINGS,
    # --- board-meetings.html ---
    ("board-meetings.html", 131): ("Board and member meetings coming up, with dates, times, and agendas. "
        "Use the search box to find a meeting."),
    ("board-meetings.html", 309): SUBMIT_PETITION,
    ("board-meetings.html", 321): BLOG_POSTS_SIDEBAR,
    ("board-meetings.html", 342): UPCOMING_MEETINGS,
    # --- individual-petition-page.html ---
    ("individual-petition-page.html", 171): PETITION_AUTHOR,
    ("individual-petition-page.html", 203): COMMENTS,
    ("individual-petition-page.html", 541): RELATED_POSTS,
    ("individual-petition-page.html", 582): SUBMIT_PETITION,
    ("individual-petition-page.html", 595): BLOG_POSTS_SIDEBAR,
    ("individual-petition-page.html", 629): UPCOMING_MEETINGS,
    # --- roadmap-and-priorities.html ---
    ("roadmap-and-priorities.html", 116): ("The cooperative's plans for the future, in priority order. "
        "Members vote on project priority, and the board approves the projects that move into production."),
    ("roadmap-and-priorities.html", 215): ("The project members voted the top priority and the board approved "
        "\u2014 currently being built. Select Read Full Project for the details."),
    ("roadmap-and-priorities.html", 229): ("Cast your vote for the project you think should come next. "
        "The most-voted projects rise to the top of the roadmap."),
    # --- vote-history.html ---
    ("vote-history.html", 177): ("A summary of all voting activity in the cooperative \u2014 totals for "
        "petitions, votes cast, and board approvals."),
    ("vote-history.html", 188): "The total number of votes cast by members across all petitions.",
    ("vote-history.html", 200): "Petitions currently open for voting.",
    ("vote-history.html", 212): "Petitions whose voting has closed.",
    ("vote-history.html", 224): "The total number of Yes votes cast across all petitions.",
    ("vote-history.html", 236): "The total number of No votes cast across all petitions.",
    ("vote-history.html", 248): "Petitions approved by the board after member voting.",
    ("vote-history.html", 265): ("Every petition you have voted on, with how you voted. "
        "Use the search box to find a vote by petition title."),
    # --- project-management-individual-page.html ---
    ("project-management-individual-page.html", 190): ("What this project sets out to deliver. "
        "Check off each goal as it is completed."),
    ("project-management-individual-page.html", 211): ("The member petition behind this project \u2014 the original "
        "proposal, who submitted it, and how members voted."),
    ("project-management-individual-page.html", 243): PETITION_AUTHOR,
    ("project-management-individual-page.html", 276): ("Recent code changes for this project, pulled from GitHub. "
        "Select GitHub to view the full repository."),
    ("project-management-individual-page.html", 410): COMMENTS,
    # --- notifications.html ---
    ("notifications.html", 168): ("Choose which email notifications you receive about petitions, discussions, "
        "voting, board decisions, meetings, projects, and member activity."),
    # --- security.html ---
    ("security.html", 168): ("Manage your password, two-factor authentication, active sessions, trusted devices, "
        "and login history to keep your account safe."),
    # --- account-deactivation.html ---
    ("account-deactivation.html", 168): ("Temporarily deactivate your account, or request permanent closure. "
        "You can choose what happens to your profile and contributions."),
    # --- account-settings.html ---
    ("account-settings.html", 169): ("Your public profile details \u2014 your photo, name, and the information "
        "other members see."),
    ("account-settings.html", 186): "Your member details, such as your username and profile URL.",
    ("account-settings.html", 214): "Your professional background and skills, shown on your member profile.",
    ("account-settings.html", 251): "Your private contact details. These are not shown publicly.",
    # --- member-profile.html ---
    ("member-profile.html", 131): ABOUT_BRIAN,
    ("member-profile.html", 137): ("Petitions this member recently voted on, with how they voted. "
        "Use the search box to find a vote by title."),
    ("member-profile.html", 300): VOTING_HISTORY,
    ("member-profile.html", 510): PROF_SUMMARY,
    ("member-profile.html", 520): EMPLOYMENT,
    ("member-profile.html", 671): EDUCATION,
    ("member-profile.html", 701): ACHIEVEMENTS,
    ("member-profile.html", 712): ("Finish the steps below to complete your profile. "
        "Each step you complete fills in more of the ring."),
    ("member-profile.html", 738): ABOUT_BRIAN_SIDEBAR,
    ("member-profile.html", 750): OCCUPATION,
    ("member-profile.html", 755): EXPERIENCE_CARD,
    # --- member-profile-voting-history.html ---
    ("member-profile-voting-history.html", 138): VOTING_HISTORY,
    ("member-profile-voting-history.html", 346): ABOUT_BRIAN_SIDEBAR,
    ("member-profile-voting-history.html", 358): OCCUPATION,
    ("member-profile-voting-history.html", 363): EXPERIENCE_CARD,
    # --- member-profile-experience.html ---
    ("member-profile-experience.html", 138): PROF_SUMMARY,
    ("member-profile-experience.html", 148): EMPLOYMENT,
    ("member-profile-experience.html", 299): EDUCATION,
    ("member-profile-experience.html", 329): ACHIEVEMENTS,
    ("member-profile-experience.html", 340): ABOUT_BRIAN_SIDEBAR,
    ("member-profile-experience.html", 352): OCCUPATION,
    ("member-profile-experience.html", 357): EXPERIENCE_CARD,
    # --- modal partials ---
    ("partials/modals/change-photo.html", 13): ("Choose an image from your device to use as your profile picture. "
        "The preview shows how it will look before you save it."),
    ("partials/modals/delete-account-permanently.html", 13): ("Permanently delete your account, profile, and personal "
        "information. This cannot be undone, and you will lose access to TownHall."),
    ("partials/modals/delete-personal-information.html", 13): ("Request removal of the personal information on your "
        "account \u2014 your name, contact details, photo, and profile. Your petitions, comments, and voting "
        "history are community contributions and are not removed by this request."),
    ("partials/modals/security-account-recovery.html", 13): ("Set up recovery options so you can get back into your "
        "account if you forget your password or lose access to a device \u2014 a recovery email, a phone number, "
        "or backup codes."),
    ("partials/modals/security-active-sessions.html", 13): ("Devices and browsers currently signed in to your account. "
        "Remove any session you do not recognize \u2014 that device will be signed out immediately."),
    ("partials/modals/security-change-password.html", 13): ("Create a strong password with at least 12 characters, "
        "mixing uppercase and lowercase letters, numbers, and special characters. Avoid common words or "
        "easily guessed personal information."),
    ("partials/modals/security-login-history.html", 14): ("A record of previous sign-ins to your account, with the date, "
        "time, device, browser, and location of each login when available. Check here if you notice anything unfamiliar."),
    ("partials/modals/security-trusted-devices.html", 13): ("Devices and browsers you have marked as trusted, so you are "
        "not asked to verify every time you sign in. Remove any device you no longer use."),
    ("partials/modals/security-two-factor-authentication.html", 14): ("Two-factor authentication adds a second "
        "verification step after your password, so your account stays protected even if your password is stolen."),
    ("partials/modals/security-two-factor-authentication.html", 35): ("Set up an authenticator app by scanning the QR "
        "code or entering the code manually, then enter the 6-digit code the app generates to turn on "
        "two-factor authentication."),
}

def main():
    by_file = {}
    for (f, ln), text in EDITS.items():
        by_file.setdefault(f, []).append((ln, text))
    errors = []
    changed = 0
    for f, edits in sorted(by_file.items()):
        with open(f, encoding="utf-8") as fh:
            lines = fh.readlines()
        for ln, text in edits:
            line = lines[ln - 1]
            hit = [p for p in PLACEHOLDERS if p in line]
            if len(hit) != 1:
                errors.append(f"{f}:{ln}: expected exactly 1 placeholder, found {len(hit)}: {line.strip()[:120]}")
                continue
            if "tip-bubble" not in line:
                errors.append(f"{f}:{ln}: line has no tip-bubble: {line.strip()[:120]}")
                continue
            lines[ln - 1] = line.replace(hit[0], text)
            changed += 1
        with open(f, "w", encoding="utf-8") as fh:
            fh.writelines(lines)
    print(f"changed={changed} expected={len(EDITS)}")
    if errors:
        print("ERRORS:")
        for e in errors:
            print(" ", e)
        sys.exit(1)

if __name__ == "__main__":
    main()
