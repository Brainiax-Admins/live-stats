import { useEffect, useRef, useState } from "react";
import { AvatarIcon, FactionIcon, LeadIcon } from "./Icons";

function Stat({ value, active, delta }) {
  return (
    <span className={`stat ${active ? "is-flash" : ""}`}>
      {value}
      {active && delta ? (
        <em className={delta > 0 ? "delta-up" : "delta-down"}>
          {delta > 0 ? `+${delta}` : delta}
        </em>
      ) : null}
    </span>
  );
}

function MemberRow({ member, flash, isLead }) {
  return (
    <div className={`member-row ${flash ? "is-updated" : ""} ${isLead ? "is-lead" : ""}`}>
      <span className="avatar">
        {isLead ? <LeadIcon /> : <AvatarIcon />}
      </span>
      <span className="member-name">
        <span className="member-label">{member.name}</span>
        {isLead ? (
          <em>
            <span className="lead-badge-full">Team Lead</span>
            <span className="lead-badge-short">Lead</span>
          </em>
        ) : null}
      </span>
      <Stat value={member.sales} active={flash?.sales} delta={flash?.salesDelta} />
    </div>
  );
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

function getTeamGroups(team) {
  if (Array.isArray(team.groups) && team.groups.length) {
    return team.groups;
  }

  const members = [...(team.members || [])];
  const leadName = String(team.leadName || "").trim();
  if (!leadName) {
    return [{ id: `${team.id}-group`, leadName: "", members }];
  }

  const alreadyListed = members.some((member) =>
    isLeadNameMatch(member.name, leadName)
  );
  const withLead = alreadyListed
    ? members
    : [
        {
          id: `${team.id}-lead`,
          name: leadName,
          xfers: team.leadXfers ?? 0,
          sales: team.leadSales ?? 0,
          isLead: true,
        },
        ...members,
      ];

  return [{ id: `${team.id}-group`, leadName, members: withLead }];
}

function StatHead() {
  return (
    <div className="stat-head">
      <span className="stat-head-spacer" aria-hidden="true" />
      <span className="stat-head-spacer" aria-hidden="true" />
      <span>SALES</span>
    </div>
  );
}

function LeadGroup({ group, flashes, showHead }) {
  return (
    <div className="lead-group">
      {showHead ? <StatHead /> : null}
      {group.members.map((member) => {
        const isLead =
          member.isLead || isLeadNameMatch(member.name, group.leadName);

        return (
          <MemberRow
            key={member.id}
            member={member}
            flash={flashes[member.id]}
            isLead={isLead}
          />
        );
      })}
    </div>
  );
}

function teamSalesTotal(groups) {
  const seen = new Set();
  return groups.reduce((total, group) => {
    return (
      total +
      group.members.reduce((groupTotal, member) => {
        if (seen.has(member.id)) return groupTotal;
        seen.add(member.id);
        return groupTotal + (Number(member.sales) || 0);
      }, 0)
    );
  }, 0);
}

function FactionSales({ teams }) {
  const totalSales = teams.reduce(
    (total, team) => total + teamSalesTotal(getTeamGroups(team)),
    0
  );
  const previousSales = useRef(totalSales);
  const [salesUpdated, setSalesUpdated] = useState(false);

  useEffect(() => {
    if (previousSales.current === totalSales) return undefined;
    previousSales.current = totalSales;
    setSalesUpdated(true);
    const timer = window.setTimeout(() => setSalesUpdated(false), 1800);
    return () => window.clearTimeout(timer);
  }, [totalSales]);

  return (
    <span className={`team-sales ${salesUpdated ? "is-updated" : ""}`}>
      <small>Total Sales</small>
      <strong>{totalSales}</strong>
    </span>
  );
}

function TeamBlock({ team, flashes, index }) {
  const groups = getTeamGroups(team);
  const splitLeads = groups.length > 1;

  return (
    <section
      className={`team-block ${splitLeads ? "has-split-leads" : ""}`}
      style={{ "--team-delay": `${index * 0.35}s` }}
    >
      <div className="team-head">
        <span className="team-head-shine" aria-hidden="true" />
        <span className="lead-icon">
          <LeadIcon />
        </span>
        <h3>{team.title}</h3>
        <span className="lead-chip">
          {groups.filter((group) => group.leadName).length > 1 ? "Leads" : "Lead"}
        </span>
      </div>

      {splitLeads ? null : <StatHead />}

      <div className={`member-list ${splitLeads ? "is-split" : ""}`}>
        {groups.map((group) => (
          <LeadGroup
            key={group.id}
            group={group}
            flashes={flashes}
            showHead={splitLeads}
          />
        ))}
      </div>
    </section>
  );
}

export default function FactionCard({ faction, flashes, saleHit }) {
  return (
    <article
      className={`faction-card theme-${faction.theme || "titans"} ${
        saleHit ? "is-sale-hit" : ""
      }`}
    >
      <header className="faction-head">
        <span className="faction-icon">
          <FactionIcon theme={faction.theme} />
        </span>
        <h2>{faction.name}</h2>
        <FactionSales teams={faction.teams} />
      </header>

      <div className="faction-body">
        {faction.teams.map((team, index) => (
          <TeamBlock key={team.id} team={team} flashes={flashes} index={index} />
        ))}
      </div>
    </article>
  );
}
