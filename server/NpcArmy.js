const { table } = require('./catalog')
const characters = table('characters').filter((row) => row.Name)

function starterArmy() {
  const mission = table('missions').find(
    (row) => row.DefendNPC === 'TutorialNPC' && row.RewardTroop
  )
  const index = characters.findIndex((row) => row.Name === mission?.RewardTroop)
  const count = Number(mission?.RewardTroopCount)
  if (index < 0 || !Number.isInteger(count) || count <= 0)
    throw new Error('Missing tutorial starter army')
  return [{ dataId: 4000000 + index, count, level: 0 }]
}

function npcArmy(account) {
  return Array.isArray(account.army) ? account.army : starterArmy()
}

module.exports = { npcArmy, starterArmy, characters }
