const { spawn } = require('child_process');

/**
 * Execute a gh CLI command and return parsed JSON output
 * @param {string[]} args - Arguments to pass to gh
 * @returns {Promise<any>} - Parsed JSON response
 */
function execGh(args) {
  return new Promise((resolve, reject) => {
    const process = spawn('gh', args);
    let stdout = '';
    let stderr = '';

    process.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    process.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    process.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`gh exited with code ${code}: ${stderr}`));
        return;
      }
      try {
        const parsed = stdout.trim() ? JSON.parse(stdout) : [];
        resolve(parsed);
      } catch (e) {
        reject(new Error(`Failed to parse gh output: ${e.message}`));
      }
    });

    process.on('error', (err) => {
      reject(new Error(`Failed to spawn gh: ${err.message}`));
    });
  });
}

/**
 * Get open PRs authored by the current user for a specific repo
 * @param {string} repo - Repository in owner/repo format
 * @returns {Promise<Array>} - Array of PR objects
 */
async function getMyOpenPRs(repo) {
  const args = [
    'pr', 'list',
    '--author', '@me',
    '--state', 'open',
    '-R', repo,
    '--json', 'number,title,url,createdAt,updatedAt,reviewDecision,isDraft'
  ];

  return execGh(args);
}

/**
 * Fetch PRs from multiple repos
 * @param {string[]} repos - Array of repo strings in owner/repo format
 * @returns {Promise<Array>} - Array of PR objects with repo info
 */
async function getAllMyPRs(repos) {
  const results = await Promise.allSettled(
    repos.map(async (repo) => {
      const prs = await getMyOpenPRs(repo);
      return prs.map(pr => ({ ...pr, repo }));
    })
  );

  const allPRs = [];
  for (const result of results) {
    if (result.status === 'fulfilled') {
      allPRs.push(...result.value);
    } else {
      console.error('Failed to fetch PRs:', result.reason.message);
    }
  }

  return allPRs;
}

/**
 * Calculate the age of a PR in days
 * @param {string} createdAt - ISO date string
 * @returns {number} - Age in days (fractional)
 */
function calculateAgeDays(createdAt) {
  const created = new Date(createdAt);
  const now = new Date();
  const diffMs = now - created;
  return diffMs / (1000 * 60 * 60 * 24);
}

/**
 * Format age for display
 * @param {number} ageDays - Age in days
 * @returns {string} - Formatted age string
 */
function formatAge(ageDays) {
  if (ageDays < 1) {
    const hours = Math.floor(ageDays * 24);
    return `${hours}h`;
  } else if (ageDays < 7) {
    return `${Math.floor(ageDays)}d`;
  } else if (ageDays < 30) {
    const weeks = Math.floor(ageDays / 7);
    return `${weeks}w`;
  } else {
    const months = Math.floor(ageDays / 30);
    return `${months}mo`;
  }
}

/**
 * Get color status based on PR age and thresholds
 * @param {number} ageDays - Age in days
 * @param {Object} thresholds - { yellow, orange, red } day thresholds
 * @returns {string} - 'green', 'yellow', 'orange', or 'red'
 */
function getColorStatus(ageDays, thresholds) {
  if (ageDays >= thresholds.red) {
    return 'red';
  } else if (ageDays >= thresholds.orange) {
    return 'orange';
  } else if (ageDays >= thresholds.yellow) {
    return 'yellow';
  }
  return 'green';
}

/**
 * Get the worst (most severe) color status from a list
 * @param {string[]} colors - Array of color strings
 * @returns {string} - The worst color
 */
function getWorstColor(colors) {
  const priority = { red: 4, orange: 3, yellow: 2, green: 1 };
  let worst = 'green';
  let worstPriority = 0;

  for (const color of colors) {
    if (priority[color] > worstPriority) {
      worst = color;
      worstPriority = priority[color];
    }
  }

  return worst;
}

module.exports = {
  getMyOpenPRs,
  getAllMyPRs,
  calculateAgeDays,
  formatAge,
  getColorStatus,
  getWorstColor
};
