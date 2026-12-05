import dynamic from 'next/dynamic'
import React, { type JSX } from 'react'

const NoSsr = (props: { children: JSX.Element }): JSX.Element => <>{props.children}</>

export default dynamic(() => Promise.resolve(NoSsr), {
  ssr: false,
})
