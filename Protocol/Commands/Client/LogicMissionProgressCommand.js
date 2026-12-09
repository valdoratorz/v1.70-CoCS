//CoC1.70 ARMv7 native decode at VM0x751f4
class LogicMissionProgressCommand {
  static type = 519

  static decode(stream) {
    const type = 519 //commandType
    const missionDataId = stream.readInt() //missionDataId
    const subTick = stream.readInt() //commandSubTick
    return { type, missionDataId, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.missionDataId) //missionDataId
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicMissionProgressCommand
