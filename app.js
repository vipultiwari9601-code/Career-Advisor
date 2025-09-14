const form = document.getElementById('profileForm');
const suggestionsEl = document.getElementById('suggestions');
const downloadBtn = document.getElementById('downloadBtn');
let careers = [];

// Load careers JSON
async function loadCareers() {
  try {
    const res = await fetch('careers.json', {cache: "reload"});
    careers = await res.json();
  } catch (e) {
    const cached = localStorage.getItem('careers_cache');
    if (cached) careers = JSON.parse(cached);
    else {
      suggestionsEl.innerText = 'Unable to load career data.';
      console.error(e);
    }
  }
  localStorage.setItem('careers_cache', JSON.stringify(careers));
}
loadCareers();

function getCheckedValues(name) {
  return Array.from(document.querySelectorAll(`input[name="${name}"]:checked`)).map(el => el.value);
}

// Enhanced scoring using interests, strengths, skills, goals, workStyle, personality
function scoreCareer(profile, career) {
  let score = 0;

  // Interests
  const interestMatches = profile.interests.filter(i => career.tags.includes(i));
  score += 3 * interestMatches.length;

  // Strengths mapped to tags
  const map = {
    math: ['math','analytics','coding','finance'],
    creativity: ['design','visual','creativity','arts'],
    communication: ['business','management','communication','media','teaching','marketing'],
    logical: ['coding','problem-solving','research','analytics'],
    visual: ['design','visual','arts'],
    leadership: ['management','leadership','teamwork','business'],
    teamwork: ['team','collaboration','business'],
    patience: ['healthcare','teaching','research'],
    organization: ['project-management','finance','administration'],
    analytical: ['analytics','research','data'],
    empathy: ['healthcare','teaching','social'],
    observation: ['research','science','analytics']
  };

  const strengthMatches = profile.strengths.filter(s => (map[s]||[]).some(t => career.tags.includes(t)));
  score += 2 * strengthMatches.length;

  // Skills
  const skillMatches = profile.skills.filter(s => (career.skills.map(k => k.toLowerCase()).includes(s)));
  score += 2 * skillMatches.length;

  // Goals
  if (profile.goals && career.tags.includes(profile.goals)) score += 1;

  // Work Style / Personality (light scoring)
  if (profile.workStyle && career.tags.includes(profile.workStyle)) score += 1;
  if (profile.personality && career.tags.includes(profile.personality)) score += 1;

  // Education match
  if (career.education.some(ed => ed.toLowerCase().includes(profile.background))) score += 1;

  return score;
}

function suggestCareers(profile) {
  const scored = careers.map(c => ({...c, score: scoreCareer(profile, c)}));
  const sorted = scored.sort((a,b) => b.score - a.score);
  const filtered = sorted.filter(s => s.score>0);
  return filtered.length ? filtered.slice(0,5) : sorted.slice(0,3);
}

function renderSuggestions(list) {
  if (!list || list.length === 0) {
    suggestionsEl.innerHTML = '<p>No suggestions found.</p>';
    return;
  }

  suggestionsEl.innerHTML = '';
  list.forEach(c => {
    const div = document.createElement('div');
    div.className = 'career';

    // dynamic border color based on score
    let borderColor = '#ccc'; // weak
    if (c.score >= 10) borderColor = 'green';       // strong match
    else if (c.score >=5) borderColor = 'var(--accent)'; // medium

    div.style.borderLeftColor = borderColor;

    // Highlight matched skills/interests
    const matchedSkills = getCheckedValues('skills').filter(s => c.skills.map(k => k.toLowerCase()).includes(s));
    const matchedInterests = getCheckedValues('interest').filter(i => c.tags.includes(i));

    div.innerHTML = `
      <h3>${c.title}</h3>
      <p>${c.description}</p>
      <p><strong>Required skills:</strong> ${c.skills.join(', ')}</p>
      <p><strong>Suggested education:</strong> ${c.education.join(', ')}</p>
      ${matchedSkills.length ? `<p><strong>Matched Skills:</strong> ${matchedSkills.join(', ')}</p>` : ''}
      ${matchedInterests.length ? `<p><strong>Matched Interests:</strong> ${matchedInterests.join(', ')}</p>` : ''}
    `;
    suggestionsEl.appendChild(div);
  });

  // Save last result
  localStorage.setItem('last_suggestions', JSON.stringify(list));
}

form.addEventListener('submit', e => {
  e.preventDefault();
  const profile = {
    interests: getCheckedValues('interest'),
    strengths: getCheckedValues('strength'),
    skills: getCheckedValues('skills'),
    goals: document.getElementById('goals').value.toLowerCase(),
    workStyle: document.getElementById('workStyle').value.toLowerCase(),
    personality: document.getElementById('personality').value.toLowerCase(),
    background: document.getElementById('background').value.toLowerCase()
  };
  const list = suggestCareers(profile);
  renderSuggestions(list);
});

// show last saved suggestions if any
window.addEventListener('load', () => {
  const last = localStorage.getItem('last_suggestions');
  if (last) renderSuggestions(JSON.parse(last));
});

// PDF Download
downloadBtn.addEventListener('click', () => {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const last = JSON.parse(localStorage.getItem('last_suggestions') || '[]');
  doc.setFontSize(16);
  doc.text("Career Suggestions", 14, 20);
  doc.setFontSize(11);
  if (!last.length) {
    doc.text("No suggestions to export. Fill the form and get suggestions first.", 14, 30);
  } else {
    let y = 30;
    last.forEach((c, idx) => {
      doc.text(`${idx+1}. ${c.title}`, 14, y);
      y += 6;
      doc.text(`Skills: ${c.skills.join(', ')}`, 16, y);
      y += 6;
      doc.text(`Education: ${c.education.join(', ')}`, 16, y);
      y += 8;
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
    });
  }
  doc.save('career_suggestions.pdf');
});
