import React, { useEffect, useState } from 'react'
import { api } from '../api'
export default function NetworkStatus(){
  const [data,setData]=useState(null)
  const [err,setErr]=useState('')
  useEffect(()=>{ (async()=>{ try { setData(await api('/network')); } catch(e){ setErr(e.message) } })() },[])
  return <div className='p-6'><h1 className='text-xl font-bold'>Server & Network</h1>{err&&<p className='text-red-500'>{err}</p>}{data&&<pre className='mt-4 bg-gray-100 p-4 rounded'>{JSON.stringify(data,null,2)}</pre>}</div> }
