const { npcStarEntries } = require('../../../server/NpcCatalog')
const PiranhaMessage = require('../../PiranhaMessage')
const config = require('../../../config.json')
const { home } = require('../../../server/store')
const { upgradeLevels } = require('../../../server/UnitLevels')



function readCount(stream) {
  const count = stream.readInt() //entryCount
  if (count < 0 || count > 10000) throw new Error('Invalid avatar array count')
  return count
}

function readSlots(stream) {
  const count = readCount(stream)
  const slots = []
  for (let i = 0; i < count; i++) {
    const dataId = stream.readInt() //dataId
    const value = stream.readInt() //value
    slots.push({ dataId, value })
  }
  return slots
}

class OwnHomeDataMessage extends PiranhaMessage {
  constructor(client, account) {
    super()
    this.client = client
    this.account = account
    this.id = 24101
  }

  decode() {
    this.secondsSinceLastSave = this.readInt() //secondsSinceLastSave
    {
    //CoC1.70 ARMv7 decode VM0x99888; ARM64 port omits base version.
      const homeVersion = config.clientVariant === 'original-armv7' ? this.readInt() : null //homeVersion
      const highId = this.readInt() //homeHighId
      const lowId = this.readInt() //homeLowId
      const homeJson = this.readString() //homeJson
      const shieldDurationSeconds = this.readInt() //shieldDurationSeconds
      const defenseRating = this.readInt() //defenseRating
      const defenseKFactor = this.readInt() //defenseKFactor
      this.home = {
        homeVersion,
        highId,
        lowId,
        homeJson,
        shieldDurationSeconds,
        defenseRating,
        defenseKFactor
      }
    }
    {
    //CoC1.70 ARMv7 native decode VM0x70164; ARM64 port omits base version.
      const avatarVersion = config.clientVariant === 'original-armv7' ? this.readInt() : null //avatarVersion
      const accountHighId = this.readInt() //accountHighId
      const id = this.readInt() //accountLowId
      const homeHighId = this.readInt() //homeHighId
      const homeLowId = this.readInt() //homeLowId
      const hasAlliance = this.readByte() //isInAlliance
      let alliance = null
      if (hasAlliance === 1) {
        const highId = this.readInt() //allianceHighId
        const lowId = this.readInt() //allianceLowId
        const name = this.readString() //allianceName
        const badgeDataId = this.readInt() //badgeDataId
        const role = this.readInt() //allianceRole
        alliance = { highId, lowId, name, badgeDataId, role }
      }
      const legacyAvatarField0 = this.readInt() //legacyAvatarField0
      const legacyAvatarField1 = this.readInt() //legacyAvatarField1
      const legacyAvatarField2 = this.readInt() //legacyAvatarField2
      const legacyAvatarField3 = this.readInt() //legacyAvatarField3
      const name = this.readString() //name
      const facebookId = this.readString() //facebookId
      const level = this.readInt() //expLevel
      const experience = this.readInt() //expPoints
      const diamonds = this.readInt() //diamonds
      const freeDiamonds = this.readInt() //freeDiamonds
      const attackRating = this.readInt() //attackRating
      const attackKFactor = this.readInt() //attackKFactor
      const score = this.readInt() //score
      const nameSetByUser = this.readByte() //nameSetByUser
      const resourceCaps = readSlots(this)
      const resources = readSlots(this)
      const units = readSlots(this)
      const upgrades = readSlots(this)
      const allianceUnits = readSlots(this)
      const completedMissionCount = readCount(this) //completedMissionCount
      const completedMissions = []
      for (let i = 0; i < completedMissionCount; i++) completedMissions.push(this.readInt()) //missionDataId
      const legacyDataSlotArray0 = readSlots(this)
      const legacyDataSlotArray1 = readSlots(this)
      const legacyDataSlotArray2 = readSlots(this)
      this.avatar = {
        avatarVersion,
        accountHighId,
        id,
        homeHighId,
        homeLowId,
        alliance,
        legacyAvatarField0,
        legacyAvatarField1,
        legacyAvatarField2,
        legacyAvatarField3,
        name,
        facebookId,
        level,
        experience,
        diamonds,
        freeDiamonds,
        attackRating,
        attackKFactor,
        score,
        nameSetByUser,
        resourceCaps,
        resources,
        units,
        upgrades,
        allianceUnits,
        completedMissions,
        legacyDataSlotArray0,
        legacyDataSlotArray1,
        legacyDataSlotArray2
      }
    }
  }

  encode() {
    const account = this.account
    this.writeInt(0) //secondsSinceLastSave
    { //clientHome
      if (config.clientVariant === 'original-armv7') {
        this.writeInt(0) //homeVersion
      }
      this.writeInt(0) //homeHighId
      this.writeInt(account.id) //homeLowId
      this.writeString(JSON.stringify(home(account))) //homeJson
      this.writeInt(604800) //shieldDurationSeconds
      this.writeInt(0) //defenseRating
      this.writeInt(0) //defenseKFactor
    }
    { //clientAvatar
      if (config.clientVariant === 'original-armv7') {
        this.writeInt(0) //avatarVersion
      }
      this.writeInt(0) //accountHighId
      this.writeInt(account.id) //accountLowId
      this.writeInt(0) //homeHighId
      this.writeInt(account.id) //homeLowId
      this.writeByte(account.alliance ? 1 : 0) //isInAlliance
      if (account.alliance) {
        this.writeInt(account.alliance.highId) //allianceHighId
        this.writeInt(account.alliance.lowId) //allianceLowId
        this.writeString(account.alliance.name) //allianceName
        this.writeInt(account.alliance.badgeDataId) //badgeDataId
        this.writeInt(account.alliance.role) //allianceRole
      }
      this.writeInt(0) //legacyAvatarField0
      this.writeInt(10) //legacyAvatarField1
      this.writeInt(0) //legacyAvatarField2
      this.writeInt(0) //legacyAvatarField3
      this.writeString(account.name) //name
      this.writeString(null) //facebookId
      this.writeInt(account.level) //expLevel
      this.writeInt(account.experience) //expPoints
      this.writeInt(account.diamonds) //diamonds
      this.writeInt(0) //freeDiamonds
      this.writeInt(0) //attackRating
      this.writeInt(0) //attackKFactor
      this.writeInt(account.score) //score
      this.writeByte(account.nameSetByUser ?? 1) //nameSetByUser
      this.writeInt(2) //resourceCapCount
      this.writeInt(3000001) //goldDataId
      this.writeInt(2000000) //goldCap
      this.writeInt(3000002) //elixirDataId
      this.writeInt(2000000) //elixirCap
      this.writeInt(2) //resourceCount
      this.writeInt(3000001) //goldDataId
      this.writeInt(account.gold) //gold
      this.writeInt(3000002) //elixirDataId
      this.writeInt(account.elixir) //elixir
      const army = account.army || []
      this.writeInt(army.length) //unitTypeCount
      for (const troop of army) {
        this.writeInt(troop.dataId) //characterDataId
        this.writeInt(troop.count) //unitCount
      }
      const upgrades = upgradeLevels(account)
      this.writeInt(upgrades.length) //unitUpgradeCount
      for (const troop of upgrades) {
        this.writeInt(troop.dataId) //characterDataId
        this.writeInt(troop.level) //unitUpgradeLevel
      }
      const allianceArmy = account.allianceArmy || []
      this.writeInt(allianceArmy.length) //allianceUnitCount
      for (const troop of allianceArmy) {
        this.writeInt(troop.dataId) //characterDataId
        this.writeInt(troop.count) //unitCount
      }
      const completedMissions = account.completedMissions || []
      this.writeInt(completedMissions.length) //completedMissionCount
      for (const missionDataId of completedMissions) {
        this.writeInt(missionDataId) //missionDataId
      }
      const npcStars = npcStarEntries(account)
      this.writeInt(npcStars.size) //npcStarCount
      for (const [npcDataId, stars] of npcStars) {
        this.writeInt(npcDataId) //npcDataId
        this.writeInt(stars) //npcStars
      }
      this.writeInt(0) //npcLootedGoldCount
      this.writeInt(0) //npcLootedElixirCount
    }
  }
}

module.exports = OwnHomeDataMessage
