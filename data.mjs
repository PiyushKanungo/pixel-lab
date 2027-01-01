// Reads public GitHub data for one user. No dependencies, one GraphQL call.
const QUERY = `query($login:String!){
  user(login:$login){
    contributionsCollection{ contributionCalendar{ totalContributions
      weeks{ contributionDays{ date contributionCount contributionLevel } } } }
    repositories(first:30, privacy:PUBLIC, isFork:false, ownerAffiliations:OWNER, orderBy:{field:PUSHED_AT,direction:DESC}){
      nodes{ name isArchived
        languages(first:8, orderBy:{field:SIZE,direction:DESC}){ edges{ size node{ name } } }
        defaultBranchRef{ target{ ... on Commit{ history(first:8){ nodes{
          messageHeadline committedDate author{ user{ login } } } } } } } } } } }`;

export async function load(login, token) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'pixel-lab' },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors || !json.data?.user) throw new Error('GitHub: ' + JSON.stringify(json.errors ?? json));
  const u = json.data.user;
  const cal = u.contributionsCollection.contributionCalendar;
  const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
  const weeks = cal.weeks.map(w => w.contributionDays.map(d => ({ date: d.date, count: d.contributionCount, level: LEVEL[d.contributionLevel] })));
  const days = weeks.flat();
  // A day that has only just started does not break the streak.
  let i = days.length - 1, streak = 0;
  if (i >= 0 && days[i].count === 0) i--;
  while (i >= 0 && days[i].count > 0) { streak++; i--; }

  const bytes = {};
  for (const r of u.repositories.nodes) for (const e of r.languages.edges) bytes[e.node.name] = (bytes[e.node.name] ?? 0) + e.size;
  const sum = Object.values(bytes).reduce((a, b) => a + b, 0) || 1;
  const languages = Object.entries(bytes).sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, share: n / sum }));

  const commits = u.repositories.nodes
    .flatMap(r => (r.defaultBranchRef?.target?.history?.nodes ?? [])
      .filter(c => c.author?.user?.login?.toLowerCase() === login.toLowerCase() && !/^merge /i.test(c.messageHeadline))
      .slice(0, 4).map(c => ({ repo: r.name, text: c.messageHeadline, date: c.committedDate })))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  return { login, weeks, total: cal.totalContributions, today: days.at(-1)?.count ?? 0, streak, languages, commits, repos: u.repositories.nodes.length };
}
