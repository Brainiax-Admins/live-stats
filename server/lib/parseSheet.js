const FACTION_ORDER = ["Bullz", "Sales Titans", "Markhors", "Elites"];

const THEME_BY_FACTION = {
  bullz: "bullz",
  "sales titans": "titans",
  titans: "titans",
  markhors: "markhors",
  markhor: "markhors",
  elites: "elites",
  elite: "elites",
};

function slug(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizeName(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function isLeadNameMatch(memberName, leadName) {
  const member = normalizeName(memberName);
  const lead = normalizeName(leadName);
  if (!member || !lead) return false;
  if (member === lead) return true;
  return lead.startsWith(`${member} `) || member.startsWith(`${lead} `);
}

function findLeadMember(members, leadName) {
  const exact = members.find(
    (member) => normalizeName(member.name) === normalizeName(leadName)
  );
  if (exact) return exact;

  const partialMatches = members.filter((member) =>
    isLeadNameMatch(member.name, leadName)
  );
  return partialMatches.length === 1 ? partialMatches[0] : null;
}

function toNumber(value) {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(String(value).replace(/,/g, "").trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeHeader(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

function headerIndex(headers, aliases) {
  return headers.findIndex((header) => aliases.includes(header));
}

export function parseSheetRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error("Sheet is empty or missing a header row.");
  }

  if (rows.length < 2) {
    throw new Error(
      "Sheet is connected, but it has no member rows yet. Add Faction, Team, Lead, Member, Xfers, and Sales under the header row."
    );
  }

  const headers = rows[0].map(normalizeHeader);
  const factionIdx = headerIndex(headers, ["faction", "house", "group", "brand"]);
  const teamIdx = headerIndex(headers, ["team", "teamname", "squad"]);
  const leadIdx = headerIndex(headers, ["lead", "leadname", "leader", "captain"]);
  const memberIdx = headerIndex(headers, ["member", "membername", "name", "agent"]);
  const xfersIdx = headerIndex(headers, ["xfers", "xfer", "transfers", "transfer"]);
  const salesIdx = headerIndex(headers, ["sales", "sale", "score"]);

  if ([factionIdx, teamIdx, memberIdx, xfersIdx, salesIdx].some((index) => index < 0)) {
    throw new Error(
      "Sheet must include columns: Faction, Team, Lead, Member, Xfers, Sales."
    );
  }

  const factionMap = new Map();
  let lastFaction = "";
  let lastTeam = "";
  let lastLead = "";

  for (const row of rows.slice(1)) {
    if (!row || row.every((cell) => String(cell || "").trim() === "")) continue;

    const faction = String(row[factionIdx] || lastFaction).trim();
    const team = String(row[teamIdx] || lastTeam).trim();
    const leadName = String((leadIdx >= 0 ? row[leadIdx] : "") || lastLead).trim();
    const memberName = String(row[memberIdx] || "").trim();

    if (!faction || !team || !memberName) continue;
    if (
      faction.toLowerCase() === "faction" &&
      team.toLowerCase() === "team" &&
      memberName.toLowerCase() === "member"
    ) {
      continue;
    }

    lastFaction = faction;
    lastTeam = team;
    lastLead = leadName;

    const factionKey = faction.toLowerCase();
    if (!factionMap.has(factionKey)) {
      factionMap.set(factionKey, {
        id: slug(faction) || factionKey,
        name: faction,
        theme: THEME_BY_FACTION[factionKey] || "titans",
        teams: [],
        teamMap: new Map(),
      });
    }

    const factionEntry = factionMap.get(factionKey);
    const teamKey = team.toLowerCase();
    if (!factionEntry.teamMap.has(teamKey)) {
      const teamEntry = {
        id: `${factionEntry.id}-${slug(team) || teamKey}`,
        title: team,
        leadName,
        members: [],
        groups: [],
        groupMap: new Map(),
      };
      factionEntry.teamMap.set(teamKey, teamEntry);
      factionEntry.teams.push(teamEntry);
    }

    const teamEntry = factionEntry.teamMap.get(teamKey);
    if (leadName && !teamEntry.leadName) teamEntry.leadName = leadName;

    const groupKey = (leadName || teamEntry.leadName || "team").toLowerCase();
    if (!teamEntry.groupMap.has(groupKey)) {
      const groupEntry = {
        id: `${teamEntry.id}-${slug(leadName) || "group"}`,
        leadName,
        members: [],
      };
      teamEntry.groupMap.set(groupKey, groupEntry);
      teamEntry.groups.push(groupEntry);
    }

    const groupEntry = teamEntry.groupMap.get(groupKey);
    const isLead = Boolean(leadName) && isLeadNameMatch(memberName, leadName);

    groupEntry.members.push({
      id: `${teamEntry.id}-${slug(memberName) || "member"}-${groupEntry.members.length}`,
      name: memberName,
      xfers: toNumber(row[xfersIdx]),
      sales: toNumber(row[salesIdx]),
      isLead,
    });
  }

  const factions = Array.from(factionMap.values()).map(({ teamMap, ...faction }) => {
    faction.teams.forEach((team) => {
      team.groups.forEach((group) => {
        const leadName = String(group.leadName || "").trim();
        if (!leadName) return;

        const existingLead = findLeadMember(group.members, leadName);

        if (existingLead) {
          existingLead.isLead = true;
          existingLead.name = leadName;
          group.members = [
            existingLead,
            ...group.members.filter((member) => member !== existingLead),
          ];
          return;
        }

        group.members.unshift({
          id: `${group.id}-lead`,
          name: leadName,
          xfers: 0,
          sales: 0,
          isLead: true,
        });
      });

      team.members = team.groups.flatMap((group) => group.members);
      team.groups = team.groups.map(({ members, ...group }) => ({
        ...group,
        members,
      }));
      delete team.groupMap;
    });
    return faction;
  });

  factions.sort((a, b) => {
    const aIndex = FACTION_ORDER.findIndex((name) => name.toLowerCase() === a.name.toLowerCase());
    const bIndex = FACTION_ORDER.findIndex((name) => name.toLowerCase() === b.name.toLowerCase());
    const safeA = aIndex === -1 ? FACTION_ORDER.length : aIndex;
    const safeB = bIndex === -1 ? FACTION_ORDER.length : bIndex;
    return safeA - safeB;
  });

  if (!factions.length) {
    throw new Error(
      "Sheet is connected, but it has no member rows yet. Add Faction, Team, Lead, Member, Xfers, and Sales under the header row."
    );
  }

  return {
    title: "Game ON hai",
    factions,
  };
}
