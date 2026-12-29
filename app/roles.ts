type Slot = "type" | "male" | "female";
type CatalogRole = { roleId: string; title: string; line: string };
const types: CatalogRole[] = [
  { roleId: "cheater_insecure_cheater", title: "The Insecure Cheater", line: "Needs reassurance. From several sources." },
  { roleId: "cheater_player", title: "The {player}", line: "Has a rotation. Calls it a social life." },
  { roleId: "cheater_revenge_cheater", title: "The Revenge Cheater", line: "Keeps score. Always winning." },
  { roleId: "cheater_serial_cheater", title: "The Serial Cheater", line: "Same plot, new cast. Renewed every season." },
  { roleId: "cheater_opportunist", title: "The Opportunist", line: "Wasn’t looking. Just happened to be looking." },
  { roleId: "cheater_dopamine_cheater", title: "The Dopamine Cheater", line: "One notification away from a bad decision." },
];

const guys: CatalogRole[] = [
  { roleId: "partner_m_tech_bro", title: "The Tech Bro", line: "Pitched his startup on the first date. Still pre-revenue." },
  { roleId: "partner_m_gym_guy", title: "The Gym Guy", line: "Offered to spot. Kept spotting." },
  { roleId: "partner_m_basic_guy", title: "The Basic Guy", line: "Likes The Office. Loves The Office. Is The Office." },
  { roleId: "partner_m_old_rich_billionaire", title: "The Old Rich Billionaire", line: "Three yachts. Zero follow-up questions." },
  { roleId: "partner_m_quant_bro", title: "The Quant Bro", line: "Ran the numbers. Liked the odds." },
  { roleId: "partner_m_math_nerd", title: "The Math Nerd", line: "Solved for x. Found someone." },
  { roleId: "partner_m_piano_guy", title: "The Piano Guy", line: "Knows one song. It works every time." },
  { roleId: "partner_m_sensitive_englishman", title: "The Sensitive Englishman", line: "Cried at a poem. Said “cheers” after." },
  { roleId: "partner_m_art_guy", title: "The Art Guy", line: "Calls it a studio. It’s a bedroom." },
  { roleId: "partner_m_stinky_cs_student", title: "The Stinky CS Student", line: "Hasn’t showered since the hackathon. Still somehow winning." },
  { roleId: "partner_m_wattpad_guy", title: "The Wattpad Guy", line: "Already wrote them into chapter twelve." },
  { roleId: "partner_m_rockstar", title: "The Rockstar", line: "On tour. Allegedly." },
  { roleId: "partner_m_influencer", title: "The Influencer", line: "Link in bio. Partner not in bio." },
  { roleId: "partner_m_furry", title: "The Furry", line: "The fursona has a name. And a type." },
  { roleId: "partner_m_trump_supporter", title: "The Trump Supporter", line: "Red hat. Matching red flags." },
  { roleId: "partner_m_frat_boy", title: "The Frat Boy", line: "Pledged loyalty. To the frat." },
  { roleId: "partner_m_performative_male", title: "The Performative Male", line: "Reads Sally Rooney on the train. Cover facing out." },
  { roleId: "partner_m_car_guy", title: "The Car Guy", line: "Talks about torque. Means it." },
  { roleId: "partner_m_labubu_guy", title: "The Labubu Guy", line: "Collects Labubus. Collects numbers too." },
  { roleId: "partner_m_discord_mod", title: "The Discord Mod", line: "Has power in exactly one server. Uses it." },
];

const girls: CatalogRole[] = [
  { roleId: "partner_f_almond_mom", title: "The Almond Mom", line: "Ate one almond. Felt seen." },
  { roleId: "partner_f_alt_girl", title: "The Alt Girl", line: "Black nails. Blacker intentions." },
  { roleId: "partner_f_yoga_girl", title: "The Yoga Girl", line: "Very flexible. The schedule too." },
  { roleId: "partner_f_pilates_princess", title: "The Pilates Princess", line: "Matching set. Iced matcha. Zero hesitation." },
  { roleId: "partner_f_dubai_matcha_influencer", title: "The Dubai Matcha Influencer", line: "Pistachio matcha, gold flakes, ring light at brunch." },
  { roleId: "partner_f_pick_me", title: "The Pick-Me", line: "Not like other girls. Into other girls’ partners." },
  { roleId: "partner_f_nerd_girl", title: "The Nerd Girl", line: "Corrected the grammar. It worked." },
  { roleId: "partner_f_furry", title: "The Furry", line: "Paws first. Questions later." },
  { roleId: "partner_f_crystal_girl", title: "The Crystal Girl", line: "The quartz was clear. The explanation was not." },
  { roleId: "partner_f_true_crime_obsessive", title: "The True-Crime Obsessive", line: "Knows how to hide a body. And a text thread." },
  { roleId: "partner_f_sorority_girl", title: "The Sorority Girl", line: "Rush week never really ended." },
  { roleId: "partner_f_texas_girl", title: "The Texas Girl", line: "Says “y’all” in a way that’s frankly dangerous." },
  { roleId: "partner_f_one_of_the_boys", title: "One of the Boys", line: "Just one of the boys. Specifically, yours." },
];

const catalogs: Record<Slot, CatalogRole[]> = { type: types, male: guys, female: girls };

export function roleCatalog(slot: Slot) {
  return catalogs[slot].map(({ roleId, title }) => ({ roleId, title: title.replace("{player}", "Player") }));
}
