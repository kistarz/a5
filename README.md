# A5
## Authors
Names: Vanessa Pham

Emails: vanesp6@uci.edu

Note: the README template uses the word "app" to mean the "website" OR "mobile app" you build for this project.

## Project Basics
1. What framework(s) did you use?
angular


2. How can we run your app? Let us know any packages that need to be installed, what folder to start in, and either what file to open or what command(s) to run.
npm install
npm start
should run in http://localhost:4200

4. How long, in hours, did it take you to complete this assignment?
about 7 hours in total


5. What online resources did you consult when completing this assignment? List specific URLs, and cite example queries given to any AI tools.
I browsed pinterest for inspiration in terms of UI/style choices, and found a cute color palette to try:
https://id.pinterest.com/pin/773845148503377810/

my data is also from https://docs.anilist.co/ (had basically everything I needed for my features!)

I also focused on making the experience as fluent as possible for the user, so I made sure to follow these guidelines closely: https://developer.apple.com/design/human-interface-guidelines/

7. What classmates or other individuals did you consult as part of this assignment? What did you discuss?
I talked with Katie Yue mainly about how she was managing her time with this assignment, especially since finals week was coming up, and I knew I was going to be really busy. Our conversation encouraged me to start earlier, but it didn't end up happening due to my lack of time.


## Requirements
### Overall
6. How many assignment points do you believe you completed (replace the *'s with your numbers)?

*/10
- 1/1 Styling
- 1/1 Re-used Component
- 1/1 Multiple pages
- 2/2 Interactivity
- 3/3 Advanced feature
- 2/2 Use of design/ accessibility principle (1 base + 1 bonus)
- 1/2 Overall compelling submission (1 base + 1 bonus)

### Part 1: Styling
7. In a couple of sentences, describe what **styling** you applied to your app to differentiate it from your framework's default components. Make sure to point out your colors, font, and other CSS property.
Bingebun, my website, follows a cute stickery pastel theme. There is pastel blue (#b5cdff), pale blue (#dae8ff), pink (#feabc5) and pale pink (#ffd4e1), with a deep navy ink (#2b2a5a) for all text and outlines so every color pair does pass contrast checks. Headings, buttons, badges and the logo use the Fredoka font, while body text uses Nunito (did this so body text more readable). The other CSS property used throughout the app is a 3px border paired with a solid offset box shadow that was applied to every card, button, etc. Small transform tilts on stickers and badges completed the cute personality.


### Part 2: Basic features
In a couple of sentences each, describe your app's ...

8. re-usable components.
app-anime-card shows the anime's cover image, title and a tag, appearing on the Watching, Recommended, Finished, Waiting Room and Search pages. Every page also shares the header (logo, navigation and search) and footer (extra user settings). The Finished and Show details pages both use the heart rating components, and the Watching and Waiting Room pages both use the live countdown component.


9. pages.
The website has six pages:
watching/home shows in progress, recommendations, and a plan-to-watch list
waiting room countdowns to upcoming seasons
finished shows completed shows with ratings
tier list has rankings for completed series
search allows users to find and add shows from anilist
show details is a page for each anime, with its synopsis and editable progress

Users can move between the pages with the top navigation bar on desktop or the bottom tab bar on phones!


10. interactive feature(s).
Users can log their watching progress with +1/−1 episode buttons, and they can edit the season and episode directly on a show's details page.

The website also has a shows search results while the user is typing, genre filtering, sort buttons on the Finished page, 1–5 heart ratings, a "waiting for sequel" toggle, and a tier list where shows can be rated by dragging between tiers.

Users can also move shows between the Watching, Finished and Plan to watch lists, and every change is confirmed with a screen reader announcement.


### Part 3: Advanced feature
11. What advanced feature did your app implement? In **about a paragraph**, describe the feature, making sure to justify how it meaningfully impacts the user experience.
Bingebun fetches live data from the public AniList GraphQL API. The API doesn't need a key and allows requests straight from the browser! Users can search AniList's full anime catalog to add shows, so they never have to type in full titles, episode counts or cover art. On each visit, the website refreshes the episode totals and next episode air times for everything on the Watching list, so users can see whenever a new episode drops. The home page also asks AniList for recommendations based on the shows the user is currently watching and explains each pick. The Waiting Room follows each finished show's sequel link on AniList to get its premiere date and turns it into a live countdown until the sequel comes out. Responses are cached and search waits for the user to stop typing, which keeps the app fast and under AniList's rate limit. Every page shows a loading state while it waits for AniList and a clear error message if the request fails. Bingebun also backs up the user's logged data to IndexedDB. Every show's status, season, episode, heart rating, tier, etc is saved the moment it changes or is reloaded, so the user's progress is still there. A second IndexedDB store saves the Larger text and Reduce motion comfort settings, which change how the whole app looks and behaves.


### Part 4: Design & accessibility
12. In about a paragraph, describe the design or accessibility principle that your app demonstrates, making sure to justify both **WHY that principle mattered** to prioritize for your app specifically, and HOW that principle is demonstrated in your app's functionality.
Accessibility mattered because a tracker is something that is meant for people to use every day, and the most common features this website has (like the dragging and dropping tier list and rating widgets) can accidentally exclude people who use a screen reader or can't use a mouse. So to provide another form of interaction...

for the tier list, keyboard users can tab to a show and press up/down arrow to move it between tiers. The focus follows the show to its new row, and a screen reader announces the move.
whenever the page changes, the focus moves to the new page's heading (each page has its own title) and a "skip to content" link appears on the first tab press.
controls are labelled, so for example, the hearts are labeled as "3 hearts"), progress bars "Season 2, Ep 7 of 12," and countdowns are read as a calm sentence instead of ticking seconds.
extra user settings include a larger text option that scales the whole interface by 18%, and a Reduce motion option turns off all tilts and animations, which both are saved to IndexedDB

