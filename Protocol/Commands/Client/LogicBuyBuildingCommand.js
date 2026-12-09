//CoC1.70 ARMv7 native decode at VM0x730b0
class LogicBuyBuildingCommand {
  static type = 500

  static decode(stream) {
    const type = 500 //commandType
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

module.exports = LogicBuyBuildingCommand
