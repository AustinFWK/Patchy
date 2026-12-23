from scraper import get_latest_patch_notes, get_latest_article_url, is_youtube_link, get_patch_notes_from_url
from valorant.formatter import html_to_discord_markdown
# --- Test Scrape Output ---
   
html = get_patch_notes_from_url("https://playvalorant.com/en-us/news/game-updates/valorant-patch-notes-13-11/")
#print(html)

print(html_to_discord_markdown(html[0]))

#print(type(html))