const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');

async function testUpload() {
    const formData = new FormData();
    formData.append('json', fs.createReadStream('./sample_data.json'));

    try {
        const response = await axios.post('http://localhost:4000/api/admin/bulk', formData, {
            headers: formData.getHeaders()
        });
        console.log(response.data);
    } catch (err) {
        console.error(err.response ? err.response.data : err.message);
    }
}

testUpload();
