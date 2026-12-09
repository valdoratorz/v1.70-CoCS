//CoC1.70 ARMv7 decode VM0x77038; server base VM0x771d0
class LogicJoinAllianceCommand {
  static type = 1

  static decode(stream) {
    const allianceHighId = stream.readInt() //allianceHighId
    const allianceLowId = stream.readInt() //allianceLowId
    const allianceName = stream.readString() //allianceName
    const badgeDataId = stream.readInt() //badgeDataId
    const isAllianceCreation = stream.readByte() //isAllianceCreation
    const commandId = stream.readInt() //commandId
    const subTick = stream.readInt() //subTick
    return {
      type: 1,
      allianceHighId,
      allianceLowId,
      allianceName,
      badgeDataId,
      isAllianceCreation,
      commandId,
      subTick
    }
  }

  static encode(stream, command) {
    stream.writeInt(command.allianceHighId) //allianceHighId
    stream.writeInt(command.allianceLowId) //allianceLowId
    stream.writeString(command.allianceName) //allianceName
    stream.writeInt(command.badgeDataId) //badgeDataId
    stream.writeByte(command.isAllianceCreation) //isAllianceCreation
    stream.writeInt(command.commandId) //commandId
    stream.writeInt(command.subTick) //subTick
  }
}

module.exports = LogicJoinAllianceCommand
