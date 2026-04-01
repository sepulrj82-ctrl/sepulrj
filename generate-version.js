const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let env = process.argv.slice(2);

function generateAppVersion() {
  // Get the current date and time
  const currentDate = new Date();

  // Get the git hash
  let gitHash = '';
  try {
    gitHash = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
  } catch (error) {
    console.warn('Could not retrieve git hash:', error.message);
    gitHash = 'unknown';
  }

  // Generate the version string in the format "YYYY.MM.DD.HHmmss-gitHash"
  const versionString = `${currentDate.getFullYear()}${String(currentDate.getMonth() + 1).padStart(2, '0')}${String(currentDate.getDate()).padStart(2, '0')}.${String(currentDate.getHours()).padStart(2, '0')}${String(currentDate.getMinutes()).padStart(2, '0')}${String(currentDate.getSeconds()).padStart(2, '0')}-${gitHash}-${env}`;

  // Create the version file
  const versionFilePath = path.join(__dirname, 'version.json');
  fs.writeFileSync(versionFilePath, JSON.stringify({ version: versionString }, null, 2));

  console.log(`Application version: ${versionString}`);
}

generateAppVersion();
