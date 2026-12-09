//CoC1.70 ARMv7 native decode at VM0x75530
class LogicPlaceAlliancePortalCommand {
  static type = 601

  static decode(stream) {
    const type = 601 //commandType
    const x = stream.readInt() //x
    const y = stream.readInt() //y
    const dataId = stream.readInt() //dataId
    const subTick = stream.readInt() //commandSubTick
    return { type, x, y, dataId, subTick }
  }

  static encode(stream, command) {
    stream.writeInt(command.x) //x
    stream.writeInt(command.y) //y
    stream.writeInt(command.dataId) //dataId
    stream.writeInt(command.subTick) //commandSubTick
  }
}

module.exports = LogicPlaceAlliancePortalCommand
