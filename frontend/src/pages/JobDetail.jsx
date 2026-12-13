import { useParams } from 'react-router-dom'

export default function JobDetail() {
  const { id } = useParams()
  return <div className="p-8"><h1 className="text-2xl font-bold">Job {id}</h1></div>
}
