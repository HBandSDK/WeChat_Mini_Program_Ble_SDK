// pages/movementPattern/index.ts
import { veepooBle, veepooFeature } from '../../miniprogram_dist/index'

// 按运动数据 content 计算运动模式展示信息
function buildMovementView(content: any) {
  const exerciseData = content || {}
  const movementData = (exerciseData.head && exerciseData.head.movementData) || {}
  let sportTypeText = '--'
  const value = movementData.sportType
  if (value !== undefined && value !== null && value !== '') {
    sportTypeText = typeof value === 'string' ? value : ('类型 ' + value)
  }
  return {
    exerciseData,
    movementData,
    sportTypeText,
    hasDuration: movementData.duration !== undefined,
    hasPauseTimes: movementData.pauseTimes !== undefined
  }
}

Page({

  /**
   * 页面的初始数据
   */
  data: {
    crcData: {},
    exerciseData: {},
    movementData: {},
    sportTypeText: '--',
    hasDuration: false,
    hasPauseTimes: false,
    progressText: '',
    d5Text: '',
    sportModeIndex: 0,
    // 常用运动模式，完整列表见文档 sportType 枚举表格 0~188
    sportModes: [
      { label: '跑步（通用）', value: 0 },
      { label: '户外跑步', value: 1 },
      { label: '户外步行', value: 2 },
      { label: '室内跑步', value: 3 },
      { label: '室内步行', value: 4 },
      { label: '徒步', value: 5 },
      { label: '户外骑行', value: 7 },
      { label: '室内骑行', value: 8 },
      { label: '游泳', value: 12 },
      { label: '跳绳', value: 15 },
      { label: '瑜伽', value: 16 },
      { label: '马拉松', value: 45 }
    ]
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {
    this.notifyMonitorValueChange()
  },

  onSportModeChange(e: any) {
    this.setData({
      sportModeIndex: Number(e.detail.value)
    })
  },

  // 开启运动模式（携带运动模式类型）
  startMovementPatternD5DataManager() {
    const sportMode = this.data.sportModes[this.data.sportModeIndex]
    veepooFeature.veepooSendAppStartMovementPatternD5DataManager({
      switch: 'start',
      sportType: sportMode ? sportMode.value : 0
    })
  },
  // 关闭运动模式
  stopMovementPatternD5DataManager() {
    veepooFeature.veepooSendAppStartMovementPatternD5DataManager({
      switch: 'stop'
    })
  },
  // 读取运动模式
  readMovementPatternD5DataManager() {
    veepooFeature.veepooSendAppStartMovementPatternD5DataManager({
      switch: 'read'
    })
  },

  // 读取三个运动数据的 CRC
  readMovementPatternD3DataManager() {
    veepooFeature.veepooSendAppStartMovementPatternD3DataManager()
  },

  // 按模块读取运动数据，module 1/2/3
  readMovementPatternD34DataManager(e: any) {
    const module = Number(e.currentTarget.dataset.module) || 1
    this.setData({
      exerciseData: {},
      movementData: {},
      sportTypeText: '--',
      hasDuration: false,
      hasPauseTimes: false,
      progressText: '读取中：0%'
    })
    veepooFeature.veepooSendReadMovementPatternD4DataManager({
      module: module
    })
  },

  // 监听订阅 notifyMonitorValueChange
  notifyMonitorValueChange() {
    let self = this
    veepooBle.veepooWeiXinSDKNotifyMonitorValueChange(function (e: any) {
      console.log('运动模式数据：', e)
      if (!e) return

      if (e.type == 14) {
        // 运动数据 CRC
        self.setData({
          crcData: e.content || {}
        })
      } else if (e.type == 15) {
        // 开启 / 关闭 / 读取 运动模式，以及设备主动上报
        if (e.content && e.content.duration !== undefined) {
          // 设备主动上报：时长、步数、步频、心率、卡路里
          self.setData({
            d5Text: e.name + '：时长 ' + e.content.duration + ' 秒' +
              '，步数 ' + e.content.steps +
              '，步频 ' + e.content.pace +
              '，心率 ' + e.content.heartRate +
              '，卡路里 ' + e.content.calories
          })
        } else {
          let status = e.status || (e.content && e.content.status) || ''
          self.setData({
            d5Text: e.name + (status ? '：' + status : '')
          })
        }
      } else if (e.type == 16) {
        if (e.content) {
          // 最后一包：完整数据
          const view = buildMovementView(e.content)
          self.setData({
            progressText: '',
            exerciseData: view.exerciseData,
            movementData: view.movementData,
            sportTypeText: view.sportTypeText,
            hasDuration: view.hasDuration,
            hasPauseTimes: view.hasPauseTimes
          })
        } else {
          // 进度包
          self.setData({
            progressText: '读取中：' + (e.Progress || 0) + '%'
          })
        }
      }
    })
  }
})
