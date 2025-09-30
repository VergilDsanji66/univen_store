import React, { useState } from 'react'

const Test = () => {
    const[loading, setLoading] = useState(false)

    const handleFileUpload = async(event) => {
        const file = event.target.files[0]
        if(!file) return
        setLoading(true)
        const data = new FormData()
        data.append("file", file)
        data.append("upload_preset", "mightwork")
        data.append("cloud_name", "daebqt8pr")

        const res = await fetch("https://api.cloudinary.com/v1_1/daebqt8pr/upload", {
            method: "POST",
            body: data
        })

        const uploadImageURL = await res.json()
        console.log(uploadImageURL.url)
        setLoading(false)
    }

  return (
    <div className='file-upload'>
        {
            loading ? "uploading" : ''
        }
        <div className="upload-container">
            <input type='file' className='file-input' onChange={handleFileUpload}/>
        </div>
    </div>
  )
}

export default Test