import { useThree } from '@react-three/fiber'
import { useCampusEditorStore } from '../../store/campusEditorStore'
import { useUiStore } from '../../store/uiStore'
import { useEffect } from 'react'

export function CampusExportBridge() {
  const scene = useThree((s) => s.scene)
  useEffect(() => {
    const notify = useUiStore.getState().showToast
    async function run() {
      if (useCampusEditorStore.getState().exporting) return
      useCampusEditorStore.setState({ exporting: true })
      notify('正在打包校园模型')
      try {
        const root = scene.getObjectByName('campus-plan')
        if (!root) throw new Error('校园场景尚未加载')
        const { exportCampus } = await import('../../service/exportCampus')
        const stats = await exportCampus(root)
        notify('校园 GLB 导出完成')
        window.dispatchEvent(new CustomEvent('campus-export-done', { detail: stats }))
      } catch (error) {
        notify('导出失败', String(error))
        window.dispatchEvent(new CustomEvent('campus-export-done', { detail: { error: String(error) } }))
      } finally {
        useCampusEditorStore.setState({ exporting: false })
      }
    }
    window.addEventListener('campus-export', run)
    return () => window.removeEventListener('campus-export', run)
  }, [scene])
  return null
}
